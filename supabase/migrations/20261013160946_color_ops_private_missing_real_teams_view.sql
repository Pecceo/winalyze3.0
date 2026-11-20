CREATE OR REPLACE VIEW color_ops.pending_real_team_colors WITH (security_invoker=true) AS
SELECT t.id AS team_id,t.name,t.logo,
CASE WHEN t.logo IS NOT NULL AND btrim(t.logo)<>'' THEN true ELSE false END AS logo_in_teams,
a.fetch_status AS last_audit_status,
a.audit_time AS last_audit_time,
CASE WHEN a.team_id IS NULL THEN 'UNATTEMPTED' ELSE 'REVIEW_NEEDED' END AS recovery_status
FROM public.teams t
LEFT JOIN public.team_colors c ON c.id=t.id
LEFT JOIN color_ops.team_color_audit a ON a.team_id=t.id
WHERE c.id IS NULL
AND NOT (t.name ~* '(^[0-9]+(st|nd|rd|th) ranked$|^TBC$|^TBD$|^Winner |^Loser |^To Be|placeholder)' OR coalesce(t.logo,'') ILIKE '%placeholder%');
REVOKE ALL ON color_ops.pending_real_team_colors FROM PUBLIC, anon, authenticated;
