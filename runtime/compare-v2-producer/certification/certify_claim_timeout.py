"""Disposable, production-scale certification for the claim timeout patch."""
from __future__ import annotations

import json
import os
import time
from pathlib import Path

import psycopg
from psycopg import errors


HERE = Path(__file__).resolve().parent
REPOSITORY_ROOT = HERE.parents[2]
BOOTSTRAP = HERE / "claim_timeout_disposable_bootstrap.sql"
MIGRATION = (
    REPOSITORY_ROOT
    / "supabase"
    / "migrations"
    / "20261008210741_compare_v2_claim_selection_set_based_certification.sql"
)
DSN = os.environ.get("COMPARE_V2_CLAIM_CERT_DSN")
EXECUTOR_DSN = os.environ.get("COMPARE_V2_CLAIM_CERT_EXECUTOR_DSN")
RUNNER_DSN = os.environ.get("COMPARE_V2_CLAIM_CERT_RUNNER_DSN")


LEGACY_EXPECTED_SQL = """
with latest_schedule as (
  select distinct on (l.source_entity_key) l.*
  from compare_v2.availability_ledger l
  where l.source_type='fixture_schedule'
    and l.first_available_at<=%(cutoff)s
    and compare_v2.availability_revision_is_certified(l.id,%(cutoff)s)
  order by l.source_entity_key,l.first_available_at desc,l.id desc
), selected_schedule as (
  select *
  from latest_schedule l
  where l.event_time>%(cutoff)s
    and l.event_time<=%(cutoff)s+interval '7 days'
    and coalesce(l.payload->>'fixture_id','')~'^[0-9]+$'
    and coalesce(l.payload->>'league_id','')~'^[0-9]+$'
    and (l.payload->>'league_id')::integer not in (27,390,486,609)
    and coalesce(l.payload->>'season_id','')~'^[0-9]+$'
    and coalesce(l.payload->>'home_team_id','')~'^[0-9]+$'
    and coalesce(l.payload->>'away_team_id','')~'^[0-9]+$'
    and l.payload?'kickoff_at'
  order by l.event_time,(l.payload->>'fixture_id')::integer,l.id
  limit 1
), latest_result as (
  select distinct on (l.source_entity_key) l.*
  from compare_v2.availability_ledger l cross join selected_schedule s
  where l.source_type='fixture_result'
    and l.first_available_at<=%(cutoff)s
    and l.event_time<s.event_time
    and compare_v2.availability_revision_is_certified(l.id,%(cutoff)s)
  order by l.source_entity_key,l.first_available_at desc,l.id desc
), latest_statistics as (
  select distinct on (l.source_entity_key) l.*
  from compare_v2.availability_ledger l cross join selected_schedule s
  where l.source_type='fixture_statistics_ft'
    and l.first_available_at<=%(cutoff)s
    and l.event_time<s.event_time
    and compare_v2.availability_revision_is_certified(l.id,%(cutoff)s)
  order by l.source_entity_key,l.first_available_at desc,l.id desc
), paired as (
  select r.id
  from latest_result r join latest_statistics s using(source_entity_key)
  where r.payload?&array['ht_home','ht_away','ft_90_home','ft_90_away']
  union all
  select s.id
  from latest_result r join latest_statistics s using(source_entity_key)
  where r.payload?&array['ht_home','ht_away','ft_90_home','ft_90_away']
)
select (s.payload->>'fixture_id')::integer,s.id,
       array[s.id]||coalesce(array_agg(p.id order by p.id),'{}'::bigint[])
from selected_schedule s left join paired p on true
group by s.id,s.payload;
"""


SET_BASED_EXPECTED_SQL = """
with latest_certification_event as materialized (
  select distinct on (e.ledger_id) e.ledger_id,e.event_type
  from compare_v2.availability_revision_events e
  where e.event_at<=%(cutoff)s
  order by e.ledger_id,e.event_at desc,e.id desc
), certified_ledger as materialized (
  select l.*
  from compare_v2.availability_ledger l
  join latest_certification_event e on e.ledger_id=l.id and e.event_type='certified'
  where l.source_quality_state='certified'
    and l.availability_certification_basis='live_system_observation'
    and l.first_available_at<=%(cutoff)s
), latest_schedule as (
  select distinct on (l.source_entity_key) l.*
  from certified_ledger l
  where l.source_type='fixture_schedule'
  order by l.source_entity_key,l.first_available_at desc,l.id desc
), selected_schedule as (
  select *
  from latest_schedule l
  where l.event_time>%(cutoff)s
    and l.event_time<=%(cutoff)s+interval '7 days'
    and coalesce(l.payload->>'fixture_id','')~'^[0-9]+$'
    and coalesce(l.payload->>'league_id','')~'^[0-9]+$'
    and (l.payload->>'league_id')::integer not in (27,390,486,609)
    and coalesce(l.payload->>'season_id','')~'^[0-9]+$'
    and coalesce(l.payload->>'home_team_id','')~'^[0-9]+$'
    and coalesce(l.payload->>'away_team_id','')~'^[0-9]+$'
    and l.payload?'kickoff_at'
  order by l.event_time,(l.payload->>'fixture_id')::integer,l.id
  limit 1
), latest_result as (
  select distinct on (l.source_entity_key) l.*
  from certified_ledger l cross join selected_schedule s
  where l.source_type='fixture_result' and l.event_time<s.event_time
  order by l.source_entity_key,l.first_available_at desc,l.id desc
), latest_statistics as (
  select distinct on (l.source_entity_key) l.*
  from certified_ledger l cross join selected_schedule s
  where l.source_type='fixture_statistics_ft' and l.event_time<s.event_time
  order by l.source_entity_key,l.first_available_at desc,l.id desc
), paired as (
  select r.id
  from latest_result r join latest_statistics s using(source_entity_key)
  where r.payload?&array['ht_home','ht_away','ft_90_home','ft_90_away']
  union all
  select s.id
  from latest_result r join latest_statistics s using(source_entity_key)
  where r.payload?&array['ht_home','ht_away','ft_90_home','ft_90_away']
)
select (s.payload->>'fixture_id')::integer,s.id,
       array[s.id]||coalesce(array_agg(p.id order by p.id),'{}'::bigint[])
from selected_schedule s left join paired p on true
group by s.id,s.payload;
"""


def timed_fetchone(connection: psycopg.Connection, query: str, params: dict) -> tuple[tuple, float]:
    started = time.perf_counter()
    row = connection.execute(query, params).fetchone()
    elapsed_ms = (time.perf_counter() - started) * 1000
    if row is None:
        raise AssertionError("claim reference query returned no candidate")
    return row, elapsed_ms


def main() -> None:
    if not DSN or not EXECUTOR_DSN or not RUNNER_DSN:
        raise SystemExit(
            "COMPARE_V2_CLAIM_CERT_DSN and "
            "COMPARE_V2_CLAIM_CERT_EXECUTOR_DSN and "
            "COMPARE_V2_CLAIM_CERT_RUNNER_DSN are required"
        )

    connection = psycopg.connect(DSN, autocommit=True)
    try:
        connection.execute("set role winai_function_owner")
        connection.execute(BOOTSTRAP.read_text(encoding="utf-8"))
        cutoff = connection.execute(
            "select cutoff_at from compare_v2.certification_parameters"
        ).fetchone()[0]

        legacy, legacy_ms = timed_fetchone(
            connection, LEGACY_EXPECTED_SQL, {"cutoff": cutoff}
        )
        set_based, set_based_ms = timed_fetchone(
            connection, SET_BASED_EXPECTED_SQL, {"cutoff": cutoff}
        )
        if legacy != set_based:
            raise AssertionError("set-based PIT selection differs from the legacy contract")

        with psycopg.connect(EXECUTOR_DSN, autocommit=True) as migration_connection:
            migration_executor = migration_connection.execute(
                """
                select current_user,session_user,r.rolsuper,r.rolcreaterole,r.rolinherit,
                       pg_has_role(current_user,'winai_function_owner','SET'),
                       pg_has_role(current_user,'winai_function_owner','USAGE')
                from pg_roles r where r.rolname=current_user
                """
            ).fetchone()
            expected_executor = (
                "postgres",
                "postgres",
                False,
                True,
                True,
                True,
                False,
            )
            if migration_executor != expected_executor:
                raise AssertionError(
                    "disposable migration role does not match production: "
                    f"{migration_executor} != {expected_executor}"
                )
            migration_connection.execute(MIGRATION.read_text(encoding="utf-8"))
        function_evidence = connection.execute(
            """
            select pg_get_userbyid(p.proowner),p.prosecdef,p.proconfig,
                   pg_get_functiondef(p.oid)
            from pg_proc p join pg_namespace n on n.oid=p.pronamespace
            where n.nspname='compare_v2' and p.proname='producer_claim_next'
            """
        ).fetchone()
        owner, security_definer, proconfig, definition = function_evidence
        if owner != "winai_function_owner" or not security_definer:
            raise AssertionError("claim function ownership/security boundary changed")
        if proconfig != ["search_path=compare_v2, public, pg_temp"]:
            raise AssertionError(f"unexpected function configuration: {proconfig}")
        normalized_definition = definition.lower()
        if "availability_revision_is_certified(" in normalized_definition:
            raise AssertionError("row-by-row certification call remains in claim function")
        if normalized_definition.count("latest_certification_event as materialized") != 2:
            raise AssertionError("set-based certification snapshots are not frozen in both phases")

        acl = connection.execute(
            """
            select
              has_function_privilege('compare_v2_producer_runtime','compare_v2.producer_claim_next(uuid)','EXECUTE'),
              has_function_privilege('compare_v2_producer_runner_login','compare_v2.producer_claim_next(uuid)','EXECUTE'),
              has_function_privilege('anon','compare_v2.producer_claim_next(uuid)','EXECUTE'),
              has_function_privilege('authenticated','compare_v2.producer_claim_next(uuid)','EXECUTE'),
              has_function_privilege('service_role','compare_v2.producer_claim_next(uuid)','EXECUTE'),
              has_table_privilege('compare_v2_producer_runner_login','compare_v2.producer_claims','SELECT')
            """
        ).fetchone()
        if acl != (True, True, False, False, False, False):
            raise AssertionError(f"claim ACL changed: {acl}")

        claims: list[dict] = []
        claim_timings: list[float] = []
        with psycopg.connect(RUNNER_DSN, autocommit=True) as runner_connection:
            for release_id in (
                "compare_v2_producer_1_1_1",
                "compare_v2_producer_1_2_0",
            ):
                batch_id = connection.execute(
                    """
                    insert into compare_v2.producer_batches(
                      producer_release_id,cutoff_at,lease_expires_at,max_claims,state
                    ) values (%s,%s,clock_timestamp()+interval '13 minutes',20,'OPEN')
                    returning batch_id
                    """,
                    (release_id, cutoff),
                ).fetchone()[0]
                runner_connection.execute("set statement_timeout='10s'")
                started = time.perf_counter()
                claim = runner_connection.execute(
                    "select compare_v2.producer_claim_next(%s::uuid)", (batch_id,)
                ).fetchone()[0]
                claim_timings.append((time.perf_counter() - started) * 1000)
                runner_connection.execute("reset statement_timeout")
                claims.append(claim)

        if any(claim["fixture_id"] != legacy[0] for claim in claims):
            raise AssertionError("Wave 1/Wave 2A claim ordering differs from legacy")
        if any(claim["schedule_ledger_id"] != legacy[1] for claim in claims):
            raise AssertionError("Wave 1/Wave 2A schedule selection differs from legacy")

        stored_claims = connection.execute(
            """
            select producer_release_id,fixture_id,schedule_ledger_id,source_ledger_ids,
                   generation_cycle_key
            from compare_v2.producer_claims
            order by producer_release_id
            """
        ).fetchall()
        if len(stored_claims) != 2:
            raise AssertionError("expected one claim per release")
        if any(row[3] != legacy[2] for row in stored_claims):
            raise AssertionError("frozen source revision set differs from legacy")
        if len({row[4] for row in stored_claims}) != 2:
            raise AssertionError("release-specific generation cycles were not preserved")

        duplicate_rejected = False
        try:
            row = stored_claims[0]
            connection.execute(
                """
                insert into compare_v2.producer_claims(
                  producer_release_id,fixture_id,generation_cycle_key,schedule_ledger_id,
                  source_revision_set_hash,source_ledger_ids,state
                )
                select producer_release_id,fixture_id,generation_cycle_key,schedule_ledger_id,
                       source_revision_set_hash,source_ledger_ids,'CLAIMED'
                from compare_v2.producer_claims
                where producer_release_id=%s and fixture_id=%s
                """,
                (row[0], row[1]),
            )
        except errors.UniqueViolation:
            duplicate_rejected = True
        if not duplicate_rejected:
            raise AssertionError("claim idempotency unique constraint did not reject a duplicate")

        counts = connection.execute(
            """
            select
              (select count(*) from compare_v2.availability_ledger),
              (select count(*) from compare_v2.availability_revision_events),
              (select count(*) from compare_v2.availability_ledger where source_type='fixture_result'),
              (select count(*) from compare_v2.availability_ledger where source_type='fixture_statistics_ft'),
              (select count(*) from compare_v2.availability_ledger where source_type='fixture_schedule')
            """
        ).fetchone()
        expected_counts = (16700, 33402, 2600, 2600, 310)
        if counts != expected_counts:
            raise AssertionError(f"scale fixture mismatch: {counts} != {expected_counts}")

        result = {
            "result": "PASS",
            "scale": {
                "availability_ledger": counts[0],
                "revision_events": counts[1],
                "fixture_result": counts[2],
                "fixture_statistics_ft": counts[3],
                "fixture_schedule": counts[4],
            },
            "legacy_reference_ms": round(legacy_ms, 3),
            "set_based_reference_ms": round(set_based_ms, 3),
            "claim_ms": {
                "wave1": round(claim_timings[0], 3),
                "wave2a": round(claim_timings[1], 3),
            },
            "pit_equivalence": True,
            "claim_selection_equivalence": True,
            "idempotency": "PASS",
            "acl": "PASS",
            "timeout_increase": False,
        }
        print(json.dumps(result, sort_keys=True))
    finally:
        try:
            connection.execute("reset role")
        except psycopg.Error:
            pass
        connection.close()


if __name__ == "__main__":
    main()
