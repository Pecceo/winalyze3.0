# ADR-0009 — Promozioni / Sconti per piani (Homepage / Price)

Data: 2025-11-09  
Stato: Accettata

## Contesto

Il modulo Price oggi gestisce piani statici. Vogliamo prevedere promozioni e sconti (temporanei o per segmento) senza rompere la UI.

## Decisione

Estendere lo schema dei piani con campi opzionali:

- `promo_tag` (text, opzionale): breve label (es. "-20%", "Black Friday").
- `discount_percentage` (integer, opzionale): sconto 0–100 su `price_cents`.
- `promo_until` (timestamptz, opzionale): fine validità promozione.
- `crossed_price_cents` (integer, opzionale): prezzo barrato di riferimento.

Regole UI:

- Se `discount_percentage` e/o `crossed_price_cents` presenti e `promo_until` è nel futuro, mostrare badge `promo_tag` e prezzo scontato calcolato lato client.
- Il prezzo visualizzato usa già `Intl.NumberFormat`; la logica di calcolo resta nel modulo Price (no breaking change).

## Conseguenze

- Migrazioni semplici (campi opzionali, backward compatible).
- Telemetria: aggiungere `hasPromo: boolean` agli eventi di funnel per analisi conversione.
- Futuro: filtrare/ordinare per promozioni (es. rank con boost per piani in promo).

## Implementazione

- Aggiungere migrazione SQL con 4 colonne opzionali nel DB.
- Estendere `PlanSchema` con i campi sopra (tutti opzionali).
- Aggiornare `formatPrice` (o wrapper) per calcolo sconto e prezzo barrato.
- Aggiungere badge/cta style in `PlanCard` se `hasPromo`.
