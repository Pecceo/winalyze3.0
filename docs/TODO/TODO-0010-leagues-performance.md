# Refactor — Extra TODO / Follow‑Up (Leagues Performance)

**Modulo / Area:** Leagues Performance (Rendimenti)  
**Refactor principale:** `docs/SUMMARY/SUMM-0010-leagues-performance.md`  
**Data:** 2025‑10‑19  
**Autore/i:** Team WinAlyze

---

## 🎯 Scopo del documento

Raccogliere le attività extra post‑refactor: miglioramenti, ottimizzazioni e verifiche.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria           | Descrizione sintetica                                                                                                                                            | Priorità | Stato   | Assegnato a |
| ------ | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------- | ----------- |
| LP‑001 | UI Tests            | PerformanceTable: indicatori sort e sticky verifiche                                                                                                             | 🔼 Alta  | ☑ Fatto | —           |
| LP‑002 | UI Tests            | PerformanceScreen: toggle, banner reset, selezione                                                                                                               | 🔼 Alta  | ☑ Fatto | —           |
| LP‑003 | i18n                | Consolidare stringhe `leagues.performance.*`                                                                                                                     | ⬆️ Media | ☑ Fatto | —           |
| LP‑004 | Performance         | Profiling render + telemetria interazioni                                                                                                                        | ⬆️ Media | ☑ Fatto | —           |
| LP‑005 | A11y                | testID / accessibilityState coerenti e checklist A11y                                                                                                            | ⬆️ Media | ☑ Fatto | —           |
| LP‑006 | Lint Global         | Ripristino regole globali e type‑aware linting post‑merge                                                                                                        | 🔼 Alta  | ☑ Fatto | —           |
| LP-007 | Query / UX          | **useTeamPerformance** — Passare `AbortSignal` al fetcher (`getTeamStatsByLeague`) per annullare richieste in-flight durante cambi rapidi di view.               | ⬆️ Media | ☑ Fatto | —           |
| LP-008 | Cache Strategy      | **useTeamPerformance** — Impostare `staleTime` (5–10 min), `gcTime` (60 min), `refetchOnWindowFocus: false`, `refetchOnReconnect: true` per caching più stabile. | ⬆️ Media | ☑ Fatto | —           |
| LP-009 | Validation / Zod    | **useTeamPerformance** — Validare i dati nel fetcher con **Zod** (`TeamStats[]` coerente, numeri coerced) per evitare NaN e incoerenze in ordinamento.           | ⬆️ Media | ☑ Fatto | —           |
| LP-010 | Sorting / Stability | **useTeamPerformance** — Migliorare sorting: coercizione numerica, fallback a 0, tie-breaker su `team_name`, gestione sicura valori nulli.                       | ⬆️ Media | ☑ Fatto | —           |
| LP-011 | Logging / Hygiene   | **useTeamPerformance** — Loggare in `onSuccess` / `onError` con `{ leagueId, viewMode, ms, count }` e rimuovere log condizionali duplicati.                      | ⬆️ Media | ☑ Fatto | —           |
| LP-012 | UX / Flags          | **useTeamPerformance** — Esporre flag helper: `canCompare`, `isSelected(id)` per semplificare la logica dei componenti UI.                                       | ⬆️ Media | ☑ Fatto | —           |
| LP-013 | UX / Selection      | **useTeamPerformance** — Aggiungere `toggleTeam(teamId)` per deselezionare se già selezionata (migliore UX interattiva).                                         | ⬆️ Media | ☑ Fatto | —           |
| LP-014 | Error / Surfacing   | **useTeamPerformance** — Esporre anche `rawError` (oltre al messaggio user-facing) per logging e debug nei componenti superiori.                                 | ⬆️ Media | ☑ Fatto | —           |
| LP-015 | Query / Safety      | **useTeamPerformance** — Applicare `enabled: !!leagueId` per evitare fetch prematuri o cast forzati.                                                             | ⬆️ Media | ☑ Fatto | —           |
| LP-016 | Error / Safety      | Garantire che `useTeamPerformance` esponga `error` come stringa sicura (o mappare in `PerformanceScreen`) per evitare output `[object Object]`.                  | ⬆️ Media | ☑ Fatto |
| LP-017 | UX / EmptyState     | In `PerformanceScreen`, usare `EmptyState` con messaggio dedicato quando non ci sono dati di rendimento per la lega selezionata.                                 | ⬆️ Media | ☑ Fatto |
| LP-018 | A11y / Testing      | Aggiungere `testID` e (se utile) descrizioni accessibilità sul container principale e sui componenti chiave (table, toggle, banner).                             | 🔽 Bassa | ☑ Fatto |
| LP-019 | TypeScript          | Utilizzare in tutto il modulo const SCOPE per alleggerire il codice                                                                                              | 🔽 Bassa | ☑ Fatto | —           |
| LP-020 | UX / Loading        | In `LoadingState`, aggiungere `flex: 1` per centrare verticalmente il loader quando usato come full-screen state.                                                | ⬆️ Media | ☑ Fatto |
| LP-021 | Error / Safety      | In `ErrorView`, normalizzare `message` a stringa sicura e aggiungere `accessibilityRole="alert"` per migliorare UX e accessibilità.                              | ⬆️ Media | ☑ Fatto |
| LP-022 | UX / Fallback       | In `PerformanceTable`, usare fallback `Sconosciuto` per `team.name` mancante e migliorare `accessibilityLabel` delle righe selezionabili.                        | ⬆️ Media | ☑ Fatto |
| LP-023 | Columns / Clarity   | Allineare `getColumns` e `useMemo`: rimuovere dipendenza finta su `teamLabel` o passare esplicitamente traduzioni/formatter come param.                          | 🔽 Bassa | ☑ Fatto |
| LP-024 | A11y / Toggle       | In `ViewModeToggle`, aggiungere `accessibilityState={{ selected }}` e ruoli espliciti per le pill.                                                               | 🔽 Bassa | ☑ Fatto |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: necessario per chiudere il ciclo del refactor o blocca altre parti.
- ⬆️ Media: migliora stabilità/UX/manutenzione ma non blocca.
- 🔽 Bassa: nice‑to‑have.

---

## 📅 Scadenze (opzionale)

| Attività | Deadline stimata | Note               |
| -------- | ---------------- | ------------------ |
| LP‑006   | 2025‑10‑26       | Dopo merge su main |

---

## 🧩 Collegamenti

- Summary: `docs/SUMMARY/SUMM-0010-leagues-performance.md`
- ADR correlata: `docs/ADR/ADR-0010-leagues-performance.md`

---

## 🪶 Note aggiuntive

- Validare sticky su device reali con diverse densità.
- Considerare placeholder/blurhash su immagini team per UX.

---

## 📈 Stato generale

**Completamento complessivo:** ~70%  
**Ultimo aggiornamento:** 2025‑10‑19
