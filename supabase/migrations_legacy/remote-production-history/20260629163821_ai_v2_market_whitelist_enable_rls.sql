-- Allinea la nuova tabella alla postura di sicurezza del resto dello schema.
-- n8n usa una connessione postgres diretta (bypassa RLS); nessun impatto sui workflow.
ALTER TABLE public.market_whitelist ENABLE ROW LEVEL SECURITY;

-- Lettura consentita ai client autenticati (es. dashboard). Scrittura solo service_role.
CREATE POLICY market_whitelist_read_auth
  ON public.market_whitelist FOR SELECT
  TO authenticated
  USING (true);
;
