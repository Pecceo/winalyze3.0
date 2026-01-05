# ADR-0019 — Match Completed Statistics (tab “Statistiche”)

**Stato:** Accettata
**Data:** 2025-11-01
**Autore/i:** Engineering
**Relazione con Refactor:** `docs/SUMMARY/SUMM-0019-match-completed-statistics.md`

> Decisione architetturale per estrarre la tab “Statistiche” delle partite concluse in un modulo autonomo, allineato al blueprint compare-teams.

---

## 1) Contesto

La tab Statistiche era implementata direttamente nella route `app/match/[id].tsx`, con logica di fetch inline, assenza di validazione runtime e coupling tra UI, calcolo e tracciamenti. Il legacy component non rispettava le convenzioni modulari adottate nei refactor più recenti, rallentando manutenzione, osservabilità e riuso di pattern.

---

## 2) Decisione

Introdurre il modulo dedicato `src/modules/match/completed/statistics` che:

- espone una screen sottile `MatchStatisticsTabScreen` consumata dalla route;
- utilizza TanStack Query v5 con chiavi locali e timeout configurato;
- valida i payload Supabase tramite Zod (`matchStatisticsSchema`) e converte verso `StatItem[]`;
- centralizza logging e analytics (`Match.Completed.Statistics.*` + feature flag `isMatchCompletedStatisticsEnabled`);
- fornisce componenti UI isolati (`StatsRow`, `StatsList`, `EmptyState`, `ErrorState`, `LoadingState`);
- mantiene fallback dinamico tra FlashList e FlatList per compatibilità.

---

## 3) Motivazioni

- Allineare la tab alle linee guida modulari adottate nei moduli match/completed.
- Garantire resilienza ai payload Supabase con guard rails Zod e fallback sicuri.
- Migliorare l’osservabilità tramite logger standard e tracciamenti analytics coerenti.
- Abilitare test/unit modulari su servizi, hook e componenti.
- Ridurre il debito tecnico della route principale e facilitare futuri redesign UI.

---

## 4) Alternative considerate

| Alternativa                                       | Pro                      | Contro                                             | Motivo esclusione                  |
| ------------------------------------------------- | ------------------------ | -------------------------------------------------- | ---------------------------------- |
| Lasciare la logica nella route legacy             | Nessuno sforzo immediato | Coupling elevato, zero validazione, difficile test | Non conforme agli standard attuali |
| Spostare solo componenti UI senza modulo completo | Refactor rapido          | Servizi/hook ancora legacy, nessuna validazione    | Non risolve root cause             |
| Affidarsi solo a tipi TypeScript senza Zod        | Zero overhead runtime    | Nessuna protezione dati corrotti, crash runtime    | Richiesta affidabilità prod        |
| Usare una sola lista FlashList senza fallback     | Performance costante     | Richiede dipendenza opzionale sempre installata    | Possibile rottura ambienti debug   |

---

## 5) Impatti

- **Tecnici:** nuova gerarchia modulo (services, hooks, components, utils, types), aggiornamento barrel `app/match/completed/components/index.ts`, script npm lint/type/test dedicati, tsconfig modulare esteso.
- **Organizzativi:** task VS Code dedicati, pipeline CI modulare (`lint/typecheck/test:match-statistics`).
- **Sul codice:** rimozione del legacy component dalla route e sostituzione con screen sottile.
- **Osservabilità:** logger centralizzato e tracking PostHog per stato (Opened/Rendered/Disabled/Error).

---

## 6) Conseguenze a lungo termine

- Pattern riutilizzabile per ulteriori tab match (es. overview grafica, advanced stats).
- Riduzione del debito tecnico nella route principale e maggiore chiarezza architetturale.
- Miglior controllo sulla qualità dei dati con clamp percentuali e fallback empty state.
- Preparazione al rollout di design token condivisi (fase successiva).

---

## 7) Stato di implementazione

| Fase            | Stato         | Note                                             |
| --------------- | ------------- | ------------------------------------------------ |
| Analisi         | ✅ Completa   | Blueprint comparato con moduli eventi/formazioni |
| Implementazione | ✅ Completa   | Modulo + integrazione route                      |
| Test            | ✅ Completa   | Unit su servizi, hook, componenti + utils        |
| Rollout         | ☐ Pianificato | Dietro feature flag `isMatchCompleted...`        |

---

## 8) Collegamenti

- Summary: `docs/SUMMARY/SUMM-0019-match-completed-statistics.md`
- TODO correlato: `docs/TODO/TODO-0019-match-completed-statistics.md`
- CI pipeline: `.github/workflows/ci-match.yml`
- Codice sorgente: `src/modules/match/completed/statistics/**`
- Route consumer: `app/match/[id].tsx`

---

## 9) Revisione e note finali

- Validazione percentuali con helper `formatPercent` (clamp 0‑100) per evitare UI incoerente.
- `QueryClient` nei test configurato con `gcTime: 0` per evitare open handle warnings.
- Nessun warning lint/type bloccante; uno stylistic rimandato al pass sui token grafici.

---

## 10) Storico versioni

| Data       | Autore      | Modifica            |
| ---------- | ----------- | ------------------- |
| 2025-11-01 | Engineering | Creazione documento |

---

**Percorso file consigliato:** `docs/ADR/ADR-0019-match-completed-statistics.md`
