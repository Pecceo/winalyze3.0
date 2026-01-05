# Refactor — Homepage / Price — Extra / Follow-Up

**Modulo / Area:** Homepage / Price  
**Refactor principale:** `docs/SUMMARY/SUMM-0004-homepage-price.md`  
**Data:** 2025-11-04  
**Autore/i:** WinAlyze Engineering

> Questo file raccoglie le attività extra post-refactor (v2.0): miglioramenti, cleanup, ottimizzazioni o scelte rimandate.

---

## 🎯 Scopo del documento

Definire in modo chiaro e tracciabile le attività non incluse nel refactor principale, ma utili per completare o potenziare il lavoro nel tempo.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria      | Descrizione sintetica                                                                                                                     | Priorità | Stato       | Assegnato a |
| ------ | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------- | ----------- |
| EX-001 | Backend        | Integrare backend reale (Supabase) per i piani: function/endpoint, `fetchPlans` con Zod, errori+retry (aggiunto backoff con jitter)       | 🔼 Alta  | ☑ Fatto     | —           |
| EX-002 | Analytics      | Preset dashboard funnel (Opened → Card.Impression → Plan.Selected → Navigate.Checkout) + alert minimi                                     | 🔼 Alta  | ☑ Fatto     | —           |
| EX-003 | Theme          | Consolidare tokens in `src/core/theme` e sostituire import locali                                                                         | ⬆️ Media | ☑ Fatto     | —           |
| EX-004 | A11y/Test      | Aggiungere testID e attributi a11y su `PlanCard` e CTA dove utile                                                                         | ⬆️ Media | ☑ Fatto     | —           |
| EX-005 | Analytics      | Arricchire eventi `Price.*` con campi standard (device, lang, user tier)                                                                  | ⬆️ Media | ☑ Fatto     | —           |
| EX-006 | i18n/UX        | Formattazione numerica prezzi con `Intl.NumberFormat` (amount/currency/interval) + fallback stringa                                       | ⬆️ Media | ☑ Fatto     | —           |
| EX-007 | E2E            | E2E smoke con Detox: apertura tab Prezzi e CTA checkout (config + test base creati, pending install dipendenze)                           | 🔽 Bassa | ⏳ In corso | —           |
| EX-008 | Docs           | Documentare varianti future (promo, sconti) come opzioni in ADR                                                                           | 🔽 Bassa | ☑ Fatto     | —           |
| EX-009 | Docs           | Allineare riferimenti storici alla rimozione di `app/prezzi.tsx` (pulizia residui)                                                        | 🔽 Bassa | ☑ Fatto     | —           |
| EX-010 | Cache Strategy | **usePlans** — Impostare cache “lunga”: `staleTime = 24h`, `gcTime = 7d` per evitare refetch inutili su dati stabili (piani prezzo)       | ⬆️ Media | ☑ Fatto     | —           |
| EX-011 | Query / UX     | **usePlans** — Policy focus: `refetchOnWindowFocus: false`, `refetchOnReconnect: true` per prevenire flicker al rientro in app            | ⬆️ Media | ☑ Fatto     | —           |
| EX-012 | Data Shape     | **usePlans** — Usare `select` per normalizzare e **ordinare per prezzo crescente** (es. `price_cents`/`rank`) a monte del rendering       | ⬆️ Media | ☑ Fatto     | —           |
| EX-013 | Query / UX     | **usePlans** — Passare `AbortSignal` al fetcher (`fetchPlans({ signal })`) per annullare richieste in-flight su cambio schermo/tab        | ⬆️ Media | ☑ Fatto     | —           |
| EX-014 | Validation     | **usePlans** — Validazione runtime con **Zod** sul payload `Plan[]` (fail-soft con log chiaro) per evitare crash da campi mancanti/`null` | ⬆️ Media | ☑ Fatto     | —           |
| EX-015 | UX / UI        | Gestire stati `loading`, `error` e `empty` in `PriceScreen` con messaggi utente dedicati e fallback UI coerente                           | 🔼 Alta  | ☑ Fatto     | —           |
| EX-016 | React / Keys   | Usare key stabile per `PlanCard` (`plan.id` o fallback su `name`) per evitare rimontaggi non necessari                                    | ⬆️ Media | ☑ Fatto     | —           |
| EX-017 | UX / Logic     | Migliorare logica di `selected plan`: toggle on/off + reset se il piano non esiste più (sync con `plans`)                                 | ⬆️ Media | ☑ Fatto     | —           |
| EX-018 | TypeScript     | Tipizzare `onScroll` con `NativeSyntheticEvent<NativeScrollEvent>` per maggiore sicurezza e coerenza con le API RN                        | 🔽 Bassa | ☑ Fatto     | —           |
| EX-019 | Lint / Style   | Rimuovere `eslint-disable react-native/sort-styles` riordinando le chiavi in `StyleSheet.create`                                          | 🔽 Bassa | ☑ Fatto     | —           |
| EX-020 | Theme / Tokens | Uniformare padding e margini hardcoded (`50`, `16`, `32`, ecc.) ai valori definiti in `tokens.spacing`                                    | ⬆️ Media | ☑ Fatto     | —           |
| EX-021 | TypeScript     | Utilizzare in tutto il modulo const SCOPE per alleggerire il codice                                                                       | 🔽 Bassa | ☑ Fatto     | —           |
| EX-022 | Analytics      | Rendere `trackCardImpression` robusto a riuso della card: reset/ref su cambio `plan` per tracciare correttamente nuove card               | ⬆️ Media | ☑ Fatto     | —           |
| EX-023 | Theme / Tokens | Spostare colori hardcoded (`#00ff88`, `#10b981`, `rgba(0,0,0,0.7)`, `TRANSPARENT`) in `priceTokens` / tema per coerenza e theming futuro  | ⬆️ Media | ☑ Fatto     | —           |
| EX-024 | UX / A11y      | Rifinire `accessibilityLabel` di `PlanCard` (testo più naturale + riuso formattazione prezzi centralizzata)                               | 🔽 Bassa | ☑ Fatto     | —           |
| EX-025 | Data Safety    | Gestire fallback colore piano: usare default (`tkn.colors.accent`) se `plan.color` manca per evitare inconsistenze o errori runtime       | ⬆️ Media | ☑ Fatto     | —           |
| EX-026 | React / List   | Aggiornare key di `plan.features` da `idx` a valore stabile (`feature` o `feature-idx`) per rendering più prevedibile                     | 🔽 Bassa | ☑ Fatto     | —           |

---

## 🧭 Criteri di Priorità

- 🔼 **Alta:** necessario per chiudere il ciclo del refactor o blocca altre parti.
- ⬆️ **Media:** migliora stabilità, UX o manutenzione ma non blocca.
- 🔽 **Bassa:** nice-to-have, può essere pianificato in seguito.

---

## 📅 Scadenze (opzionale)

| Attività | Deadline stimata | Note |
| -------- | ---------------- | ---- |
| —        | —                | —    |

---

## 🧩 Collegamenti

- **Refactor principale:** `docs/SUMMARY/SUMM-0004-homepage-price.md`
- **ADR / Decisioni correlate:** `docs/ADR/ADR-0004-homepage-price.md`
- **Modulo sorgente:** `src/modules/homepage/price/**`

---

## 🪶 Note aggiuntive

Changelog v2.0 (2025-11-04):

- Rimosso file legacy `app/prezzi.tsx`; route canonica: `app/homepage/price/index.tsx`.
- Esteso schema `PlanSchema` con `checkoutEnabled` (default `true`) e tipo `Plan` via `z.infer`.
- Migliorie accessibilità (ruoli/label, hitSlop, allowFontScaling) e design tokens (badge/pop features) + util `withAlpha`.
- Telemetria funnel: `Price.Card.Impression`, `Price.Plan.Selected`, `Price.TimeOnPage`, `Price.Scroll.Depth` (25/50/75/100).
- Test ampliati e config test alias aggiornata per `@/(core|modules|shared)`.
- EX-001: lettura diretta da `public.plans` via Supabase; endpoint/function dedicata non necessaria al momento (opzionale futura).

---

## 📈 Stato generale

**Completamento complessivo:** 96%
**Ultimo aggiornamento:** 2025-11-10

> Mantieni questo file leggero, aggiornato e vicino al modulo di riferimento.
