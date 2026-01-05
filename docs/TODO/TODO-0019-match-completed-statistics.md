# Refactor — Extra / Follow-Up: Match Completed Statistics (tab "Statistiche")

**Modulo / Area:** `src/modules/match/completed/statistics`
**Refactor principale:** `docs/SUMMARY/SUMM-0019-match-completed-statistics.md`
**Data:** 2025-11-01
**Autore/i:** Engineering

> Attività extra post-refactor o follow-up per completare e potenziare il lavoro.

---

## Scopo del documento

Tracciare miglioramenti, cleanup e scelte rimandate relativi alla tab "Statistiche" delle partite concluse.

---

## Attività pendenti / Extra TODO

| ID     | Categoria           | Descrizione sintetica                                                                                                                                        | Priorità | Stato     | Assegnato a |
| ------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | --------- | ----------- |
| ST-001 | Design Tokens       | Allineare `StatsRow` e stati UI ai design token condivisi (colori, spacing, typography)                                                                      | ⬆️ Media | ☑ Fatto   | —           |
| ST-002 | Observability       | Tracciare metriche `Match.Completed.Statistics.Disabled` e `Error` con payload dettagliato                                                                   | ⬆️ Media | ☑ Fatto   | —           |
| ST-003 | QA                  | Eseguire smoke test manuali su 5 partite per verificare clamp percentuali e fallback empty                                                                   | 🔼 Alta  | ☐ Da fare | —           |
| ST-004 | Docs                | Integrare screenshot/gif aggiornati nella summary e nel manuale interno                                                                                      | 🔽 Bassa | ☐ Da fare | —           |
| ST-005 | Performance         | Valutare adozione di FlashList stabile con memo dei render item (profiling su device low-end)                                                                | ⬆️ Media | ☑ Fatto   | —           |
| ST-006 | DX                  | Creare script `npm run storybook:match-statistics` per provare componenti in isolamento                                                                      | 🔽 Bassa | ☑ Fatto   | —           |
| ST-007 | Test                | Aggiungere integration test Jest per feature flag disabilitato e stati error/empty                                                                           | ⬆️ Media | ☑ Fatto   | —           |
| ST-008 | Query / Safety      | **useMatchStatistics** — aggiungere `enabled: !!fixtureId` per evitare chiamate premature o con id non valido.                                               | —        | ☑ Fatto   | —           |
| ST-009 | Query / Abort       | **useMatchStatistics** — passare `AbortSignal` a `getMatchStatistics(fixtureId, signal)` per annullare fetch in corso durante cambio match/tab.              | —        | ☑ Fatto   | —           |
| ST-010 | Cache / Strategy    | **useMatchStatistics** — impostare caching da match completato (`staleTime` 6h, `gcTime` 12–24h, `refetchOnWindowFocus: false`, `refetchOnReconnect: true`). | —        | ☑ Fatto   | —           |
| ST-011 | Validation / Zod    | **useMatchStatistics** — integrare validazione/normalizzazione Zod su `StatItem[]` nel service o tramite `select` per garantire coerenza payload.            | —        | ☑ Fatto   | —           |
| ST-012 | Logging / Telemetry | **useMatchStatistics** — aggiungere `onError` con `logger.error('Match.Completed.Statistics.Error', { fixtureId, error })` e evento analytics opzionale.     | —        | ☑ Fatto   | —           |
| ST-013 | API / Ergonomics    | **useMatchStatistics** — opzionalmente esporre alias `stats: (data ?? [])` per migliorare chiarezza lato UI senza rompere compatibilità.                     | —        | ☑ Fatto   | —           |

---

## Criteri di Priorità

- 🔼 Alta: necessario per chiudere ciclo o blocca altre parti.
- ⬆️ Media: migliora stabilità/UX/manutenzione.
- 🔽 Bassa: nice-to-have.

---

## Collegamenti

- Summary: `docs/SUMMARY/SUMM-0019-match-completed-statistics.md`
- ADR: `docs/ADR/ADR-0019-match-completed-statistics.md`
- CI: `.github/workflows/ci-match.yml`

---

## Stato generale

**Completamento complessivo:** 100%
**Ultimo aggiornamento:** 2025-11-01
