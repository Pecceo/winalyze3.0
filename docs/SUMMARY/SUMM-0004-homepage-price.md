# Refactor Summary — Homepage / Price

**Stato:** Completato v2.0
**Data:** 2025-11-04
**Autore/i:** WinAlyze Engineering
**Branch:** `refactor/homepage-price`
**PR:** TBD

---

## 1) Obiettivo

Allineare la tab “Prezzi” ai pattern architetturali del progetto senza cambiare la UI percepita: thin routes, modulo dedicato, Zod, TanStack Query, i18n, flags/analytics, test e CI.

## 2) Scope

- In scope: `app/homepage/price`, `src/modules/homepage/price/**`, `src/core/{i18n,analytics,flags}`, CI modulare, Babel alias.
- Out of scope: integrazione dati reali (Supabase), consolidamento tokens in `core/theme`.

## 3) Contesto e Problema

Implementazione legacy con inline styles, nessuna separazione per modulo, assenza i18n/flags/analytics e nessun test.

## 4) Approccio

- Estrarre in modulo `src/modules/homepage/price` con API a barrel.
- Zod per validare i piani; TanStack Query per fetch/caching.
- i18n per tutte le stringhe utente, flags kill-switch, analytics `Price.*`.
- SafeArea con `react-native-safe-area-context`. Tokens locali.
- CI modulare + tsconfig/eslint scoped.

## 5) Cambiamenti principali

- Thin route canonica `app/homepage/price/index.tsx` (guard nella Screen).
- Schermata `PriceScreen`, `PlanCard`, hook `usePlans`, services `queries`/`queryKeys`/`schemas`.
- i18n: nuove chiavi `price.*` e fallback per testi informativi.
- Feature flags: `isPriceEnabled()`.
- Analytics: estensione `core/analytics` con eventi `Price.*`.
- Tooling: `babel-plugin-module-resolver`, workflow CI dedicato, tsconfig modulare, ESLint override.
- Test: hook, screen, card.

### Add-on v2.0

- Rimozione route legacy `app/prezzi.tsx`; un solo ingresso canonico alla schermata.
- Estensione schema Zod: `checkoutEnabled` su `PlanSchema` (default `true`) e tipo `Plan` via `z.infer`.
- Accessibilità: ruoli/label, hitSlop, allowFontScaling; aree tappabili maggiorate.
- Telemetria funnel: `Price.Card.Impression`, `Price.Plan.Selected`, `Price.TimeOnPage`, `Price.Scroll.Depth` (25/50/75/100).
- Design tokens per badge “Più Popolare” e sfondi feature on/off; util `withAlpha` per overlay.
- Config test aggiornata per alias `@/(core|modules|shared)`; test ampliati per CTA/badge/selezione/flag disabilitante.

## 6) Impatti

- Funzionali: invariati (UI/UX equivalenti).
- Tecnici: più manutenibile, osservabile e testabile.
- Performance: invariata.

## 7) Rischi e Mitigazioni

- Alias Babel non attivo → mitigazione: plugin configurato e cache pulita.
- SafeArea in test → mitigazione: `SafeAreaProvider` con `initialMetrics`.

## 8) Dipendenze e Assunzioni

- Expo SDK 54, RN 0.81, TanStack Query v5, i18next, Zod.
- Alias `@` risolto da Babel e tsconfig.

## 9) Verifica e Qualità

- Code review interna.
- Test unitari verdi (hook/screen/card).
- Manual test in Expo Go OK.

## 10) Criteri di Accettazione

- [x] Comportamento esterno invariato
- [x] CI modulare verde (lint/type/test)
- [x] Documentazione aggiornata (ADR/Summary/TODO)

## 11) Piano di Rilascio

- Strategia: OTA (EAS Update) o in bundle con prossima build.
- Backout: kill-switch `feature:price:kill_switch`.

## 12) Aree/Files toccati

- `app/homepage/price/**` (route canonica)
- `src/modules/homepage/price/**`
- `src/core/i18n`, `src/core/analytics`, `src/core/flags`
- `.github/workflows/module-homepage-price.yml`, `babel.config.js`

Note v2.0: il file legacy `app/prezzi.tsx` è stato rimosso.

## 13) Decisioni (mini‑ADR)

- Tokens locali ora; consolidamento in `core/theme` dopo allineamento altri moduli.
- Guard spostata nella Screen per UX coerente.

## 14) Stato e Tracciamento

**Avanzamento:** 100%
**Prossimi step:** vedi TODO correlato.

## 15) Link e Riferimenti

- ADR: `docs/ADR/ADR-0004-homepage-price.md`
- TODO: `docs/TODO/TODO-0004-homepage-price.md`
