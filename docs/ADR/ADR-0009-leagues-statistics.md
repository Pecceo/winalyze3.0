# ADR-0009 — Leagues Statistics Architecture

**Stato:** Accettata
**Data:** 2025-10-19
**Autore/i:** Engineering Team
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0009-leagues-statistics.md`

> Estrarre e standardizzare la tab “Statistiche” delle leghe secondo i pattern consolidati (compare-teams) per migliorare manutenibilità, testabilità e qualità.

---

## 1) Contesto

La tab Statistiche in `app/league/components/StatisticsTab.tsx` accorpava UI, query e mapping con stili inline. L’assenza di Zod, analytics granulari e struttura a moduli rendeva difficile estendere e testare la feature. L’obiettivo è uniformare al modello compare-teams.

---

## 2) Decisione

- Creare il modulo dedicato: `src/modules/leagues/statistics` con sottostruttura `components/`, `hooks/`, `services/`, `constants/`, `utils/`.
- Validare i dati con Zod negli adapters/services.
- Data fetching con TanStack Query (query chiave unica + orchestrazione Promise.all).
- Feature flag: `isLeaguesStatisticsEnabled()` con kill-switch.
- Analytics: `Leagues.Statistics.*` per Opened, Fetch.{Success|Error|Empty}, ShowMore.Opened, Navigate.Player.
- i18n con chiavi `leagues.statistics.*` (it/en).
- ESLint strict scoped al modulo; import/order; no inline styles/color literals.
- Test unit/UI sui principali hooks e componenti; CI modulare.

---

## 3) Motivazioni

- Coerenza con gli altri moduli leagues (compare-teams).
- Riduzione del debito tecnico e separazione delle responsabilità.
- Telemetria e osservabilità migliori (analytics + logger).
- Robustezza dati (Zod) e UX consistenti (Loading/Empty/Error standard).

---

## 4) Alternative considerate

| Alternativa                          | Pro                       | Contro                                                       | Motivo esclusione        |
| ------------------------------------ | ------------------------- | ------------------------------------------------------------ | ------------------------ |
| Mantenere implementazione monolitica | Nessun refactor immediato | Scarsa manutenibilità, niente validazione/analytics standard | Non sostenibile          |
| Spostare solo le query               | Sforzo minimo             | Non risolve debito UI/struttura/test                         | Incompleto               |
| Introdurre Redux Toolkit             | Stato centralizzato       | Overkill per questo scope, già standard React Query          | Non allineato allo stack |

---

## 5) Impatti

- **Tecnici:** struttura modulare, tipizzazione più forte, linting stricter nel perimetro.
- **Organizzativi:** pattern ripetibile per future tab/refactor.
- **Sul codice:** nuovi file per modulo, i18n e analytics; container tab semplificato.
- **Sul processo / CI / QA:** workflow dedicato per typecheck/lint/test del modulo.

---

## 6) Conseguenze a lungo termine

- Facilità di estendere nuove categorie statistiche e tracciamenti.
- Maggiore affidabilità in produzione grazie a validazione e flags.
- Possibile adozione di regole boundaries a livello repo per enforcement cross-modulo.

---

## 7) Stato di implementazione

| Fase            | Stato       | Note                                     |
| --------------- | ----------- | ---------------------------------------- |
| Analisi         | ✅ Completa |                                          |
| Implementazione | ✅ Completa | Modulo estratto e cablato nel tab        |
| Test            | ✅ Completa | Hooks + UI principali, detectOpenHandles |
| Rollout         | ✅ Completa | Dietro feature flag, pronto a canary     |

---

## 8) Collegamenti

- **Refactor correlato:** `docs/SUMMARY/SUMM-0009-leagues-statistics.md`
- **Extra TODO:** `docs/TODO/TODO-0009-leagues-statistics.md`

---

## 9) Revisione e note finali

Il modulo è allineato alla “bibbia refactor”. Restano solo miglioramenti facoltativi (snapshot, boundaries, piccoli spostamenti utility) non bloccanti.

---

## 10) Storico versioni

| Data       | Autore      | Modifica                 |
| ---------- | ----------- | ------------------------ |
| 2025-10-19 | Engineering | Prima versione accettata |
