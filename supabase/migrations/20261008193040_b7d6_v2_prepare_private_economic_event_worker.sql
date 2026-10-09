
CREATE FUNCTION shadow.process_odds_change_inbox(p_limit integer DEFAULT 300)
RETURNS TABLE (
  status text, processed integer, raw_inserted integer, first_seen integer,
  quote_changes integer, quarantined integer, not_prematch integer, skipped integer)
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $body$
DECLARE
  e record;
  l record;
  v_limit integer := least(greatest(coalesce(p_limit,300),1),500);
  v_qtxt text;
  v_quote_hash uuid;
  v_raw_hash uuid;
  v_action text;
  v_pit text;
  n_processed integer:=0;
  n_inserted integer:=0;
  n_first integer:=0;
  n_changes integer:=0;
  n_quarantined integer:=0;
  n_np integer:=0;
  n_skipped integer:=0;
BEGIN
  IF NOT pg_try_advisory_xact_lock(762103, 20261008) THEN
    RETURN QUERY SELECT 'BUSY'::text,0,0,0,0,0,0,0;
    RETURN;
  END IF;

  FOR e IN
    WITH candidate AS (
      SELECT q.event_id, q.source_identifier
      FROM shadow.odds_change_inbox q
      WHERE q.processed_at IS NULL
        AND q.observed_at_utc < clock_timestamp() - interval '10 seconds'
      ORDER BY q.event_id LIMIT (v_limit * 4)
    ), first_event AS (
      SELECT DISTINCT ON (source_identifier) event_id
      FROM candidate ORDER BY source_identifier,event_id
    )
    SELECT q.* FROM shadow.odds_change_inbox q
    JOIN first_event f ON f.event_id=q.event_id
    WHERE q.processed_at IS NULL
    ORDER BY q.event_id LIMIT v_limit
    FOR UPDATE OF q SKIP LOCKED
  LOOP
    n_processed := n_processed+1;
    v_qtxt := jsonb_build_array(
      e.source_identifier,e.fixture_id,e.market_id,e.bookmaker_id,
      e.market_description,e.label,e.name,e.participants,
      trim_scale(e.decimal_odds)::text,trim_scale(e.total)::text,
      trim_scale(e.handicap)::text,e.stopped,e.probability,trim_scale(e.dp3)::text
    )::text;
    v_quote_hash := encode(substring(sha256(convert_to(v_qtxt,'UTF8')) from 1 for 16),'hex')::uuid;
    v_raw_hash := encode(substring(sha256(convert_to(jsonb_build_array(
      v_qtxt,
      to_char(e.source_created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
      to_char(e.source_updated_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
      to_char(e.latest_bookmaker_update AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    )::text,'UTF8')) from 1 for 16),'hex')::uuid;

    v_pit := CASE
      WHEN e.fixture_kickoff_utc IS NULL THEN 'MISSING_KICKOFF'
      WHEN e.fixture_status IS DISTINCT FROM 'NS' THEN 'NOT_PREMATCH'
      WHEN e.observed_at_utc >= e.fixture_kickoff_utc THEN 'POST_KICKOFF_CAPTURE'
      WHEN e.latest_bookmaker_update > e.fixture_kickoff_utc THEN 'PROVIDER_TS_AFTER_KICKOFF'
      WHEN e.latest_bookmaker_update > e.observed_at_utc THEN 'IMPOSSIBLE_PROVIDER_TS'
      ELSE 'ELIGIBLE' END;

    IF v_pit = 'NOT_PREMATCH' THEN
      v_action := 'NOT_PREMATCH';
      n_np := n_np + 1;
    ELSIF v_pit <> 'ELIGIBLE' THEN
      INSERT INTO shadow.shadow_raw_quarantine (
        source_identifier,fixture_id,league_id,reason,detail,captured_at_utc,
        provider_quote_timestamp_utc,fixture_kickoff_utc,raw_state_hash,capture_mode,raw_payload)
      VALUES (
        e.source_identifier,e.fixture_id,e.league_id,v_pit,
        'fixture_status=' || coalesce(e.fixture_status,'NULL') || ';market=' || coalesce(e.market_description,'NULL'),
        e.observed_at_utc,e.latest_bookmaker_update,e.fixture_kickoff_utc,v_raw_hash,'FULL',
        jsonb_build_object(
          'market_id',e.market_id,'bookmaker_id',e.bookmaker_id,'market_description',e.market_description,
          'label',e.label,'name',e.name,'participants',e.participants,'decimal_odds',e.decimal_odds,
          'total',e.total,'handicap',e.handicap,'stopped',e.stopped,'probability',e.probability,'dp3',e.dp3,
          'source_created_at',e.source_created_at,'source_updated_at',e.source_updated_at,
          'latest_bookmaker_update',e.latest_bookmaker_update,'source_row_updated_at_utc',e.source_row_updated_at_utc,
          'fixture_status',e.fixture_status)
      ) ON CONFLICT (source_identifier,reason,raw_state_hash) DO NOTHING;
      v_action := v_pit;
      n_quarantined := n_quarantined + 1;
    ELSE
      SELECT p.source_identifier AS sid,p.quote_hash AS qh,
             p.latest_bookmaker_update AS lbu,p.source_updated_at AS su,p.source_created_at AS sc
      INTO l
      FROM shadow.shadow_price_quotes_raw p
      WHERE p.source_identifier=e.source_identifier
        AND p.captured_at_utc <= e.observed_at_utc
      ORDER BY p.captured_at_utc DESC LIMIT 1;

      IF NOT FOUND THEN
        v_action := 'FIRST_SEEN';
      ELSIF l.qh IS DISTINCT FROM v_quote_hash THEN
        v_action := CASE WHEN e.latest_bookmaker_update IS NOT NULL AND l.lbu IS NOT NULL
                               AND e.latest_bookmaker_update < l.lbu THEN 'SKIP_STALE'
                         ELSE 'QUOTE_CHANGE' END;
      ELSIF e.latest_bookmaker_update IS NOT NULL AND l.lbu IS NOT NULL
            AND e.latest_bookmaker_update < l.lbu THEN
        v_action := 'SKIP_STALE';
      ELSIF (e.latest_bookmaker_update IS NOT NULL AND (l.lbu IS NULL OR e.latest_bookmaker_update > l.lbu))
          OR (e.source_updated_at IS NOT NULL AND (l.su IS NULL OR e.source_updated_at > l.su))
          OR (e.source_created_at IS NOT NULL AND (l.sc IS NULL OR e.source_created_at > l.sc)) THEN
        v_action := 'PROVIDER_REFRESH_ONLY';
      ELSE
        v_action := 'SKIP_IDENTICAL';
      END IF;

      IF v_action IN ('FIRST_SEEN','QUOTE_CHANGE') THEN
        INSERT INTO shadow.shadow_price_quotes_raw (
          source_identifier,captured_at_utc,event_type,fixture_id,league_id,market_id,bookmaker_id,
          market_description,label,name,participants,sort_order,decimal_odds,total,handicap,stopped,probability,dp3,
          source_created_at,source_updated_at,latest_bookmaker_update,source_row_updated_at_utc,
          fixture_kickoff_utc,fixture_status,quote_hash,raw_state_hash,capture_mode)
        VALUES (
          e.source_identifier,e.observed_at_utc,v_action,e.fixture_id,e.league_id,e.market_id,e.bookmaker_id,
          e.market_description,e.label,e.name,e.participants,e.sort_order,e.decimal_odds,e.total,e.handicap,e.stopped,
          e.probability,e.dp3,e.source_created_at,e.source_updated_at,e.latest_bookmaker_update,e.source_row_updated_at_utc,
          e.fixture_kickoff_utc,e.fixture_status,v_quote_hash,v_raw_hash,'FULL');
        n_inserted:=n_inserted+1;
        IF v_action='FIRST_SEEN' THEN n_first:=n_first+1; ELSE n_changes:=n_changes+1; END IF;
      ELSE
        n_skipped:=n_skipped+1;
      END IF;
    END IF;

    UPDATE shadow.odds_change_inbox
       SET processed_at=clock_timestamp(),processing_action=v_action
     WHERE event_id=e.event_id;
  END LOOP;

  INSERT INTO shadow.odds_change_processor_runs
    (processed,raw_inserted,first_seen,quote_changes,quarantined,not_prematch,skipped)
  VALUES (n_processed,n_inserted,n_first,n_changes,n_quarantined,n_np,n_skipped);
  RETURN QUERY SELECT 'OK'::text,n_processed,n_inserted,n_first,n_changes,n_quarantined,n_np,n_skipped;
END;
$body$;
REVOKE ALL ON FUNCTION shadow.process_odds_change_inbox(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION shadow.process_odds_change_inbox(integer) TO winai_shadow_writer;
