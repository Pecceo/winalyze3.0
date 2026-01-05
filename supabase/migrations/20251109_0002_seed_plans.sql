-- Seed: initial plans
-- Date: 2025-11-09

insert into public.plans (id, name, description, features, button_text, popular, color, checkout_enabled, price_cents, currency, interval, rank, price, period)
values
  (
    'free',
    'Free',
    'Perfetto per iniziare',
    ARRAY[
      'Accesso limitato alle statistiche',
      'Visualizzazione partite base',
      'Analisi pre-partita limitate',
      'Supporto community'
    ]::text[],
    'Piano Attuale',
    false,
    '#eceff1',
    false,
    0,
    'EUR',
    'month',
    0,
    '€0',
    '/mese'
  ),
  (
    'silver',
    'Silver',
    'Per gli appassionati',
    ARRAY[
      'Accesso completo alle statistiche',
      'Analisi pre-partita avanzate',
      'Confronti dettagliati tra squadre',
      'Notifiche in tempo reale',
      'Supporto prioritario',
      'Esportazione dati'
    ]::text[],
    'Scegli Silver',
    false,
    '#C0C0C0',
    true,
    4999,
    'EUR',
    'month',
    1,
    '€49.99',
    '/mese'
  ),
  (
    'gold',
    'Gold',
    'Per i professionisti',
    ARRAY[
      'Tutto del piano Silver',
      'Integrazione Telegram',
      'Analisi predittive AI',
      'Accesso API completo',
      'Consulenza personalizzata',
      'Gestione multi-dispositivo',
      'Backup cloud illimitato'
    ]::text[],
    'Scegli Gold',
    true,
    '#FFD700',
    true,
    7999,
    'EUR',
    'month',
    2,
    '€79.99',
    '/mese'
  )
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  features = excluded.features,
  button_text = excluded.button_text,
  popular = excluded.popular,
  color = excluded.color,
  checkout_enabled = excluded.checkout_enabled,
  price_cents = excluded.price_cents,
  currency = excluded.currency,
  interval = excluded.interval,
  rank = excluded.rank,
  price = excluded.price,
  period = excluded.period,
  updated_at = now();