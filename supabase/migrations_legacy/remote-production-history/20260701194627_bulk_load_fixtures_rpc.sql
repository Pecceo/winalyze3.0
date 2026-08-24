-- Bulk loader per fixtures: disabilita i trigger USER durante l'upsert massivo
-- per evitare il ricalcolo per-riga (classifiche/medie/goal-split) che va in timeout.
-- SECURITY DEFINER (owner=postgres) cosi' puo' fare ALTER TABLE ... DISABLE TRIGGER.
-- I trigger di sistema (FK) restano attivi: la FK su teams e' comunque garantita.
CREATE OR REPLACE FUNCTION public.bulk_load_fixtures(p_rows jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_count integer;
BEGIN
  ALTER TABLE public.fixtures DISABLE TRIGGER USER;
  v_count := public.upsert_fixtures_batch(p_rows);
  ALTER TABLE public.fixtures ENABLE TRIGGER USER;
  RETURN v_count;
END;
$$;

-- permessi di esecuzione ai ruoli usati da n8n / API
GRANT EXECUTE ON FUNCTION public.bulk_load_fixtures(jsonb) TO postgres, service_role, authenticated;;
