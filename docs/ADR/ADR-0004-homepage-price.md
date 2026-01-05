# ADR-0004 — Homepage Price Architecture

**Stato:** Accettata  
**Data:** 2025-10-19 (aggiornata il 2025-11-04 — v2.0)  
**Autore/i:** WinAlyze Engineering  
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0004-homepage-price.md`

---

## 1) Contesto

La tab “Prezzi” mostrava UI con molti inline styles, nessuna separazione modulo, nessun flag/analytics dedicati e dati locali non validati. Obiettivo: allineare la tab ai pattern di progetto (“bibbia”): thin routes, moduli in `src/modules`, Zod, TanStack Query, i18n, logger/analytics, feature flags, test e CI modulare, senza cambiare la UI percepita.

---

## 2) Decisione

- Thin route `app/homepage/price/index.tsx` che delega a `PriceScreen` (guard nella Screen).
- Modulo `src/modules/homepage/price` con `screens/`, `components/`, `hooks/`, `services/`, `constants/`, `types/`, barrel `index.ts`.
- Fetch piani tramite TanStack Query v5 + validazione Zod; chiavi in `queryKeys.ts`.
- i18n: aggiunte chiavi `price.*` e rimosse stringhe hard-coded visibili.
- Feature flags: `isPriceEnabled()` con kill-switch e fallback ENV.
- Analytics: eventi `Price.*` tramite wrapper `track`.
- Safe area: migrazione a `react-native-safe-area-context`.
- Tokens: locali al modulo per colori/spaziatura/tipografia (consolidamento futuro in `core/theme`).
- Tooling: alias Babel `@` via `module-resolver`; CI workflow modulare; tsconfig/eslint scoped; test unit (hook/screen/card).
- Legacy `app/prezzi.tsx` convertita a thin route che rende `PriceScreen` (poi rimossa in v2.0).

### Aggiornamento v2.0 (2025-11-04)

- Rimozione della route legacy `app/prezzi.tsx` per ridurre rumore; percorso canonico: `app/homepage/price/index.tsx`.
- Estensione schema Zod `PlanSchema` con campo `checkoutEnabled: boolean` (default `true`) e tipo `Plan` derivato con `z.infer`.
- Telemetria funnel aggiuntiva: `Price.Card.Impression`, `Price.Plan.Selected`, `Price.TimeOnPage`, `Price.Scroll.Depth` (25/50/75/100).
- Migliorie a11y: ruoli/label, `hitSlop` e `allowFontScaling`; target touch più ampi.
- Design tokens specifici (badge "Più Popolare", background feature on/off) + util `withAlpha` per overlay RGBA.
- Test ampliati: CTA abilitata/disabilitata, badge popolare, selezione card, flag disabilitante e stabilizzazione mock `usePlans`.
- Aggiornato mapping alias in test per supportare `@/(core|modules|shared)`.

---

## 3) Motivazioni

- Coerenza architetturale e manutenibilità.
- Runtime safety (Zod) e migliore DX (TanStack Query, barrel, alias path).
- Osservabilità (logger/analytics) e controllabilità (feature flags/kill-switch).
- Eliminare inline styles/hard-coded e preparare la strada al tema centralizzato.

---

## 4) Alternative considerate

| Alternativa                     | Pro                           | Contro                                      | Motivo esclusione          |
| ------------------------------- | ----------------------------- | ------------------------------------------- | -------------------------- |
| Lasciare implementazione legacy | Zero effort                   | Debito tecnico, no flags/analytics, no test | Non conforme agli standard |
| Tokens subito in `core/theme`   | Coerenza cross-modulo         | Impatta altri moduli non allineati          | Posticipato per iterazione |
| Usare `react-native` SafeArea   | Nessuna dipendenza aggiuntiva | Deprecated/limitata                         | Scelta lib dedicata        |

---

## 5) Impatti

- **Tecnici:** refactor del routing e spostamento codice in modulo dedicato; alias Babel richiesto in bundler.
- **Organizzativi:** CI modulare; documentazione ADR/Summary/TODO aggiornata.
- **Sul codice:** riduzione inline/hard-coded; introduzione test; estensione di `core/analytics` e `core/flags`.
- **Sul processo / CI / QA:** workflow dedicato per lint/type/test del modulo; test locali verdi.

---

## 6) Conseguenze a lungo termine

- Consolidare tokens in `src/core/theme` quando più moduli saranno allineati.
- Integrare backend reale (Supabase) mantenendo Zod e chiavi Query.
- Eventuale E2E Detox per fumata del flusso.

---

## 7) Stato di implementazione

| Fase            | Stato            | Note             |
| --------------- | ---------------- | ---------------- |
| Analisi         | ✅ Completa      |                  |
| Implementazione | ✅ Completa v2.0 | A11y/Telemetry   |
| Test            | ✅ Completa      | Hook/Screen/Card |
| Rollout         | ☐ Da pianificare | PR/Release       |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/SUMMARY/SUMM-0004-homepage-price.md`
- **Extra TODO:** `docs/TODO/TODO-0004-homepage-price-todo.md`
- **Workflow CI:** `.github/workflows/module-homepage-price.yml`

---

## 9) Revisione e note finali

La migrazione a `react-native-safe-area-context` ha richiesto un piccolo adattamento dei test (provider + initialMetrics). Alias Babel necessario per Expo Go.

---

## 10) Storico versioni

| Data       | Autore   | Modifica                                                                                                               |
| ---------- | -------- | ---------------------------------------------------------------------------------------------------------------------- |
| 2025-10-19 | WinAlyze | Creazione/aggiornamento                                                                                                |
| 2025-11-04 | WinAlyze | Aggiornamento v2.0: rimozione route legacy `/prezzi`, funnel telemetria, a11y/tokens, `checkoutEnabled`, test ampliati |
