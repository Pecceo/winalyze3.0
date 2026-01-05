# Refactor — Extra TODO / Follow‑Up

**Modulo / Area:** Leagues/Teams
**Refactor principale:** `docs/SUMMARY/SUMM-0008-leagues-teams.md`
**Data:** 2025‑10‑19
**Autore/i:** Team

> Attività extra post‑refactor: miglioramenti, cleanup, ottimizzazioni o scelte rimandate.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria           | Descrizione                                                                                                                                                      | Priorità                                                                           | Stato     | Assegnato a |
| ------ | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | --------- | ----------- | --- |
| EX‑002 | E2E                 | Aggiungere Detox: navigazione /team/:id dalla tab Squadre                                                                                                        | ⬆️ Media                                                                           | ☐ Da fare | —           |
| EX‑003 | Architettura        | Valutare estrazione tokens comuni in core/theme                                                                                                                  | 🔽 Bassa                                                                           | ☐ Da fare | —           |
| EX‑004 | Analytics           | Integrare PostHog reale per eventi e flags remoti                                                                                                                | ⬆️ Media                                                                           | ✅ Fatto  | —           |
| EX‑005 | UI                  | Gestire selezione/filtri (paginazione/ricerca) in hook ded.                                                                                                      | 🔽 Bassa                                                                           | ✅ Fatto  | —           |
| EX-006 | Query / Abort       | **useTeams** — Passare `AbortSignal` a `fetchTeamsByLeague({ ..., signal })` per annullare richieste se l’utente cambia rapidamente lega.                        | ⬆️ Media                                                                           | ✅ Fatto  | —           |
| EX-007 | Query / Key Hygiene | **useTeams** — Rafforzare `enabled: !!leagueId` e generare chiavi solo con valori definiti (`leagueId!`) per evitare cache incoerenti.                           | ⬆️ Media                                                                           | ✅ Fatto  | —           |
| EX-008 | Cache Strategy      | **useTeams** — Impostare `staleTime = 24h`, `gcTime = 24h`, `refetchOnWindowFocus: false`, `refetchOnReconnect: true`, `retry: 1` per cache stabile e UX fluida. | ⬆️ Media                                                                           | ✅ Fatto  | —           |
| EX-009 | Query / Select Sort | **useTeams** — Ordinare via `select`: `rows.sort((a,b)=>a.name.localeCompare(b.name))` per garantire lista alfabetica pronta per la UI.                          | ⬆️ Media                                                                           | ✅ Fatto  | —           |
| EX-010 | Validation / Zod    | **useTeams** — Validare nel fetcher con **Zod** (`Team[]`): coercizione numerica/id e string fallback per `name`/`logo`.                                         | 🔼 Alta                                                                            | ✅ Fatto  | —           |
| EX-011 | Logging / Hygiene   | **useTeams** — Spostare log in `onSuccess`/`onError` con `{ leagueId, ms, count                                                                                  | message }`, rimuovendo `useEffect` per evitare duplicati e semplificare i timings. | ⬆️ Media  | ✅ Fatto    | —   |
| EX-012 | Error / Surfacing   | **useTeams** — Esporre sia `errorMessage` user-facing che `rawError` per debug e telemetria (analytics/PostHog).                                                 | ⬆️ Media                                                                           | ✅ Fatto  | —           |
| EX-013 | Prefetch / UX       | **useTeams** — Aggiungere `prefetchQuery` su scroll/card visibile per caricare in anticipo squadre della prossima lega (ottimizzazione reattività).              | 🔽 Bassa                                                                           | ✅ Fatto  | —           |

---

## 📈 Stato generale

**Completamento complessivo:** 100%
**Ultimo aggiornamento:** 2025‑10‑19
