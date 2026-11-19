ALTER TABLE color_ops.team_color_audit ADD COLUMN IF NOT EXISTS source_request_id bigint;
CREATE OR REPLACE FUNCTION color_ops.collect_net(p_first bigint,p_last bigint)
RETURNS TABLE(audited_count bigint, new_colors_count bigint)
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,public,color_ops
AS $$
DECLARE n1 bigint; n2 bigint;
BEGIN
  WITH result_rows AS (
   SELECT r.id AS request_id, e.value AS v
   FROM net._http_response r
   CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN r.status_code=200 AND left(r.content,1)='{' AND (r.content::jsonb ? 'results')
    THEN r.content::jsonb->'results' ELSE '[]'::jsonb END
   ) e
   WHERE r.id BETWEEN p_first AND p_last
  ), valid_rows AS (
   SELECT r.request_id,(r.v->>'id')::integer AS team_id,
          left(coalesce(r.v->>'hash',''),80) AS image_hash,
          left(coalesce(r.v->>'status','unknown'),64) AS fetch_status,
          r.v->>'primary' AS p, r.v->>'secondary' AS s, r.v->>'text' AS fg,
          CASE WHEN r.v->>'share' ~ '^[0-9]+(\.[0-9]+)?$' THEN (r.v->>'share')::numeric ELSE NULL END share
   FROM result_rows r 
   JOIN public.teams t ON t.id=(r.v->>'id')::integer
   WHERE NOT (t.name ~* '(^[0-9]+(st|nd|rd|th) ranked$|^TBC$|^TBD$|^Winner |^Loser |^To Be|placeholder)'
             OR coalesce(t.logo,'') ILIKE '%placeholder%')
  ), up AS (
   INSERT INTO color_ops.team_color_audit(team_id,image_hash,fetch_status,proposed_primary,proposed_secondary,proposed_text,primary_share,audit_time,attempts,auto_applied,last_error,source_request_id)
   SELECT team_id,image_hash,fetch_status,p,s,fg,share,now(),1,false,
    CASE WHEN fetch_status NOT IN ('ok','needs_review','weak_dominance') THEN fetch_status ELSE NULL END,request_id
   FROM valid_rows
   ON CONFLICT(team_id) DO UPDATE
      SET image_hash=excluded.image_hash,fetch_status=excluded.fetch_status,
          proposed_primary=excluded.proposed_primary,proposed_secondary=excluded.proposed_secondary,
          proposed_text=excluded.proposed_text,primary_share=excluded.primary_share,
          audit_time=excluded.audit_time,attempts=color_ops.team_color_audit.attempts+1,
          last_error=excluded.last_error,source_request_id=excluded.source_request_id
   WHERE color_ops.team_color_audit.source_request_id IS DISTINCT FROM excluded.source_request_id
   RETURNING team_id,fetch_status,proposed_primary,proposed_secondary,proposed_text
  ), inserted AS (
   INSERT INTO public.team_colors(id,primary_color,secondary_color,text_color)
   SELECT team_id,proposed_primary,
       CASE WHEN proposed_secondary ~ '^[0-9A-F]{6}$' THEN proposed_secondary ELSE NULL END,
       proposed_text
   FROM up
   WHERE fetch_status='ok' AND proposed_primary ~ '^[0-9A-F]{6}$' AND proposed_text IN ('FFFFFF','000000')
   ON CONFLICT(id) DO NOTHING
   RETURNING id
  ), done AS (UPDATE color_ops.team_color_audit a SET auto_applied=true WHERE a.team_id IN (SELECT id FROM inserted) RETURNING 1)
  SELECT (SELECT count(*) FROM up),(SELECT count(*) FROM inserted) INTO n1,n2;
  RETURN QUERY SELECT n1,n2;
END $$;
REVOKE ALL ON FUNCTION color_ops.collect_net(bigint,bigint) FROM PUBLIC, anon, authenticated;
