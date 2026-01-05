# Refactor — Extra / Follow‑Up: Team Statistics

**Modulo / Area:** team/statistics  
**Refactor principale:** `docs/SUMMARY/SUMM-0013-team-statistics.md`  
**Data:** 2025‑10‑22  
**Autore/i:** Team WinAlyze

---

## 🎯 Scopo del documento

Raccogliere attività post‑refactor per completare e migliorare il modulo Team Statistics.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria           | Descrizione sintetica                                                                                                                                     | Priorità | Stato    | Assegnato a |
| ------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------- | ----------- |
| TS‑001 | Data Quality        | Filtrare `ballcoordinates` per soli tiri via `shottype`                                                                                                   | 🔼 Alta  | ✅ Fatto | —           |
| TS‑002 | Tests               | Aggiungere unit test su `convertCoordinates` e palette                                                                                                    | ⬆️ Media | ✅ Fatto | —           |
| TS‑003 | UX / UI             | Valutare palette discreta per banda (legend opzionale)                                                                                                    | 🔽 Bassa | ✅ Fatto | —           |
| TS‑004 | Perf                | Parametrizzare `resolution`/`kernelRadius` per device scale                                                                                               | ⬆️ Media | ✅ Fatto | —           |
| TS‑005 | Analytics           | Eventi su selezione filtri e interazioni con heatmap                                                                                                      | 🔽 Bassa | ✅ Fatto | —           |
| TS-006 | Query / Guard       | **useShotHeatmap** — aggiungere `enabled: !!teamId` per evitare fetch non valido in assenza di teamId.                                                    | ⬆️ Media | ✅ Fatto | —           |
| TS-007 | Query / Safety      | **useShotHeatmap** — passare `AbortSignal` a `getShotCoordinates(teamId, signal)` per annullare richieste in-flight su cambio squadra/unmount.            | ⬆️ Media | ✅ Fatto | —           |
| TS-008 | Query / UX          | **useShotHeatmap** — impostare `refetchOnWindowFocus: false` e `refetchOnReconnect: true` per evitare refetch/flicker inutili al rientro.                 | ⬆️ Media | ✅ Fatto | —           |
| TS-009 | Cache Strategy      | **useShotHeatmap** — portare `staleTime` a **6h** e `gcTime` a **12h**, in linea con dati che cambiano solo a seguito di nuove partite.                   | ⬆️ Media | ✅ Fatto | —           |
| TS-010 | Validation / Safety | **useShotHeatmap** — filtrare/validare coordinate prima di `convertCoordinates`/`calculateKDEHeatmap` (solo punti con `x/y` numerici validi).             | ⬆️ Media | ✅ Fatto | —           |
| TS-011 | Validation / Safety | **useShotHeatmap** — introdurre validazione (es. Zod) sul payload `ShotCoordinate[]` in `getShotCoordinates` o via `select` per dati difensivi.           | ⬆️ Media | ✅ Fatto | —           |
| TS-012 | API / Ergonomics    | **useShotHeatmap** — esporre opzionalmente `rawShots: data ?? []` oltre ai `densityPoints` per usi avanzati (debug/overlay) senza breaking changes.       | 🔽 Bassa | ✅ Fatto | —           |
| TS-013 | Query / Guard       | **useTeamStatistics** — aggiungere `enabled: !!teamId` per evitare fetch prematuro o non valido quando l’ID squadra non è ancora disponibile.             | ⬆️ Media | ✅ Fatto | —           |
| TS-014 | Query / Safety      | **useTeamStatistics** — passare `AbortSignal` a `getTeamStats(teamId, filter, signal)` per annullare richieste in-flight su cambio squadra/unmount.       | ⬆️ Media | ✅ Fatto | —           |
| TS-015 | Query / UX          | **useTeamStatistics** — impostare `refetchOnWindowFocus: false` e `refetchOnReconnect: true` per evitare refetch/flicker non necessari al rientro in app. | ⬆️ Media | ✅ Fatto | —           |
| TS-016 | Cache Strategy      | **useTeamStatistics** — aumentare `staleTime` a **6h** e `gcTime` a **24h**, allineando la cache alla frequenza reale di aggiornamento (post-partita).    | ⬆️ Media | ✅ Fatto | —           |
| TS‑017 | Validation / Safety | **useTeamStatistics** — introdurre validazione/normalizzazione (es. Zod) su `TeamStatsRow` per garantire payload coerente e prevenire crash nella UI.     | ⬆️ Media | ✅ Fatto | —           |
| TS-018 | Analytics / DX      | **useTeamStatistics** — rendere `setFilter` stabile (es. `useCallback`) e valutare tracking `Team.Statistics.Filter.Changed` sui cambi di filtro.         | 🔽 Bassa | ✅ Fatto | —           |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: migliora correttezza dei dati mostrati.
- ⬆️ Media: qualità tecnica/UX.
- 🔽 Bassa: nice‑to‑have.

---

## 🧩 Collegamenti

- **Summary:** `docs/SUMMARY/SUMM-0013-team-statistics.md`
- **ADR:** `docs/ADR/ADR-0013-team-statistics.md`

---

## 📈 Stato generale

**Completamento complessivo:** 100%  
**Ultimo aggiornamento:** 2025‑12‑03
