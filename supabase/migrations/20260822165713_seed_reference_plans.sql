-- Restore non-sensitive product reference rows in fresh local/staging environments.
-- Existing environments keep their current row values.
insert into public.plans (
  id, name, description, features, button_text, popular, color,
  checkout_enabled, price_cents, currency, interval, rank, price, period
)
values
  (
    'bronze', 'Bronze', 'Perfetto per iniziare',
    array[
      'Accesso limitato alle statistiche',
      'Visualizzazione partite base',
      'Analisi pre-partita limitate',
      'Supporto community'
    ]::text[],
    'Piano Attuale', false, '#eceff1', false, 0, 'EUR', 'month', 0, '€0', '/mese'
  ),
  (
    'silver', 'Silver', 'Per gli appassionati',
    array[
      'Accesso completo alle statistiche',
      'Analisi pre-partita avanzate',
      'Confronti dettagliati tra squadre',
      'Notifiche in tempo reale',
      'Supporto prioritario',
      'Esportazione dati'
    ]::text[],
    'Scegli Silver', false, '#C0C0C0', true, 4999, 'EUR', 'month', 1, '€49.99', '/mese'
  ),
  (
    'gold', 'Gold', 'Per i professionisti',
    array[
      'Tutto del piano Silver',
      'Integrazione Telegram',
      'Analisi predittive AI',
      'Accesso API completo',
      'Consulenza personalizzata',
      'Gestione multi-dispositivo',
      'Backup cloud illimitato'
    ]::text[],
    'Scegli Gold', true, '#FFD700', true, 7999, 'EUR', 'month', 2, '€79.99', '/mese'
  )
on conflict (id) do nothing;