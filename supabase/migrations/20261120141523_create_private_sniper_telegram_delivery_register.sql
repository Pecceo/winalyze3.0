CREATE TABLE private.winai_sniper_telegram_delivery (
  sniper_id bigint PRIMARY KEY,
  state text NOT NULL CHECK (state IN ('baseline', 'claimed', 'sent')),
  claim_token uuid,
  claim_until timestamptz,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  sent_at timestamptz,
  telegram_message_id bigint,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT winai_sniper_telegram_claim_shape CHECK (
    (state = 'claimed' AND claim_token IS NOT NULL AND claim_until IS NOT NULL)
    OR (state IN ('baseline','sent') AND claim_token IS NULL AND claim_until IS NULL)
  )
);
ALTER TABLE private.winai_sniper_telegram_delivery ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON private.winai_sniper_telegram_delivery FROM PUBLIC;
COMMENT ON TABLE private.winai_sniper_telegram_delivery IS 'Registro privato: notifiche Telegram Sniper. baseline=storico escluso, claimed=in corso, sent=Telegram confermato.';
INSERT INTO private.winai_sniper_telegram_delivery (sniper_id, state)
SELECT id, 'baseline'
FROM public.prediction_ai_sniper
WHERE id < 7976
ON CONFLICT (sniper_id) DO NOTHING;