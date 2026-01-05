# ADR-0018 — Match Completed Events (tab “Eventi”)

**Stato:** Accettata
**Data:** 2025-10-27
**Autore/i:** Engineering
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0018-match-completed-events.md`

> Decisione architetturale per estrarre la tab “Eventi” delle partite concluse in un modulo dedicato, allineato agli standard (compare‑teams).

---

## 1) Contesto

La tab “Eventi” per partite concluse era implementata in modo eterogeneo all’interno della route `app/match/[id].tsx`, con accoppiamento UI/dati, scarsa validazione dei payload e tracciamenti non standard. Ciò rendeva difficile la manutenzione, i test e l’osservabilità.

---

## 2) Decisione

Creare il modulo dedicato `src/modules/match/completed/events` con struttura completa (components, hooks, services, constants, types, screens, utils) che:

- usa TanStack Query v5 con chiavi locali (`services/queryKeys.ts`),
- valida i payload con Zod (fallback sicuro `[]` + logging),
- integra logger e analytics (`Match.Completed.Events.*`),
- gestisce feature flag (`isMatchCompletedEventsEnabled`),
- espone una screen sottile (`MatchEventsTabScreen`) e route thin che la compone,
- UI con SectionList, header per tempi, riga VAR, flip own‑goal, EventIcon condivisa, tokens UI.

---

## 3) Motivazioni

- Standardizzazione dei pattern di modulo (coerenza con compare‑teams).
- Affidabilità dei dati tramite validazione runtime (Zod) e fallback sicuri.
- Migliore osservabilità (logger Sentry‑aware + analytics coerenti).
- Separazione delle responsabilità e testabilità aumentata (servizi/hook/componenti isolati).
- CI modulare e tempi di feedback ridotti.

---

## 4) Alternative considerate

| Alternativa                                    | Pro                   | Contro                                        | Motivo esclusione                   |
| ---------------------------------------------- | --------------------- | --------------------------------------------- | ----------------------------------- |
| Mantenere implementazione legacy in route      | Nessun refactor       | Accoppiamento, scarsa testabilità/validazione | Non scala, non allineato a standard |
| Spostare solo componenti UI senza servizi/hook | Minimo sforzo         | Dati/validazione ancora legacy                | Non risolve root cause              |
| Evitare Zod e affidarsi a tipi TS              | Zero overhead runtime | Nessuna guardia a runtime, crash silenziosi   | Richiesta affidabilità prod         |
| Dipendere da FlashList fisso                   | Performance migliori  | Hard dep, compatibilità                       | Scelto fallback dinamico/FlatList   |

---

## 5) Impatti

- Tecnici: adozione TanStack Query v5, Zod, tokens UI; consolidamento EventIcon in shared; timeout fetch con cleanup.
- Organizzativi: script NPM e workflow CI modulari; task VS Code per il modulo.
- Sul codice: nuova gerarchia `src/modules/match/completed/events/**`, route aggiornata, tsconfig modulare.
- Processo / CI / QA: lint/typecheck/test a scope di modulo; tracciamenti analytics standard.

---

## 6) Conseguenze a lungo termine

- Pattern riutilizzabile per altre tab dei match (es. statistiche/formazioni concluse).
- Riduzione debito tecnico e costi di manutenzione.
- Maggiore visibilità su anomalie dati (logger + Sentry in prod).

---

## 7) Stato di implementazione

| Fase            | Stato         | Note                                  |
| --------------- | ------------- | ------------------------------------- |
| Analisi         | ✅ Completa   |                                       |
| Implementazione | ✅ Completa   | Modulo, route, tokens, flag           |
| Test            | ✅ Completa   | Unit su utils/servizi/hook/componenti |
| Rollout         | ☐ Pianificato | Dietro feature flag                   |

---

## 8) Collegamenti

- Summary: `docs/SUMMARY/SUMM-0018-match-completed-events.md`
- TODO extra: `docs/TODO/TODO-0018-match-completed-events.md`
- CI: `.github/workflows/ci-match.yml`
- Area codice: `src/modules/match/completed/events/**`

---

## 9) Revisione e note finali

- Risolto “open handles” in test tramite `gcTime: 0` su QueryClient nei test.
- Warning TypeScript/@typescript‑eslint noto ma non bloccante (nessun errore lint).

---

## 10) Storico versioni

| Data       | Autore      | Modifica            |
| ---------- | ----------- | ------------------- |
| 2025-10-27 | Engineering | Creazione documento |

---

**Percorso file consigliato:** `docs/ADR/ADR-0018-match-completed-events.md`
