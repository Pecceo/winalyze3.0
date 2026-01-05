# Refactor — Extra / Follow‑Up

**Modulo / Area:** player/synopsis (Panoramica)
**Refactor principale:** `docs/SUMMARY/SUMM-0015-player-synopsis.md`
**Data:** 2025‑10‑25
**Autore/i:** Engineering

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria             | Descrizione sintetica                                                                                                                                                | Priorità | Stato     | Assegnato a |
| ------ | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- | ----------- |
| EX-001 | i18n                  | Estrarre tutte le stringhe residue nei file di traduzione del modulo                                                                                                 | ⬆️ Media | ✔ Fatto   | —           |
| EX‑002 | Tokens                | Spostare palette rating (`getRatingColor`) in constants/tokens condivisi                                                                                             | ⬆️ Media | ☐ Da fare | —           |
| EX‑003 | CI                    | Valutare job CI modulare dedicato al player/synopsis                                                                                                                 | 🔽 Bassa | ☐ Da fare | —           |
| EX‑004 | UX                    | Valutare aggiunta acronimi ruolo nei marker del campo (es. ST, LW)                                                                                                   | 🔽 Bassa | ☐ Da fare | —           |
| EX-005 | Query / Safety        | **usePlayerSynopsis** — passare `AbortSignal` a tutti i fetcher (`getOverviewStats`, `getDetailedStats`, ecc.) per annullare richieste in-flight.                    | ⬆️ Media | ✔ Fatto   | —           |
| EX-006 | Query / UX            | **usePlayerSynopsis** — impostare `refetchOnWindowFocus: false` e `refetchOnReconnect: true` per prevenire refresh automatici al rientro in app.                     | ⬆️ Media | ✔ Fatto   | —           |
| EX-007 | Cache Strategy        | **usePlayerSynopsis** — estendere `staleTime` (10–30 min) e `gcTime` (12–24h) per tutte le query; uniformare valori fra overview/detailed/sidelined.                 | ⬆️ Media | ✔ Fatto   | —           |
| EX-008 | Validation / Safety   | **usePlayerSynopsis** — aggiungere validazione `Zod` o normalizzazione `select` nei fetcher per proteggere da dati incompleti o `null`.                              | ⬆️ Media | ✔ Fatto   | —           |
| EX-009 | Logging / Hygiene     | **usePlayerSynopsis** — loggare con maggior dettaglio indicando quali query hanno fallito (`overviewError`, `detailedError`, ecc.).                                  | ⬆️ Media | ✔ Fatto   | —           |
| EX-010 | Analytics / Hygiene   | **usePlayerSynopsis** — migrare tracciamenti `track()` da `useEffect` a `onSuccess/onError` per ridurre duplicazioni ed effetti multipli.                            | ⬆️ Media | ✔ Fatto   | —           |
| EX-011 | Query / API Design    | **usePlayerSynopsis** — esportare stato aggregato `loading` / `error` per semplificare gestione lato screen.                                                         | ⬆️ Media | ✔ Fatto   | —           |
| EX-012 | Query / Safety        | **usePositionRatings** — passare `AbortSignal` a `getLineups` e `getMatchRatings` per annullare richieste in-flight su cambio giocatore/unmount.                     | ⬆️ Media | ✔ Fatto   | —           |
| EX-013 | Cache Strategy        | **usePositionRatings** — aumentare `staleTime` (es. ≥ 30 min) e `gcTime` (12–24h) dato che posizioni medie e rating cambiano solo post-partita.                      | ⬆️ Media | ✔ Fatto   | —           |
| EX-014 | Data Shape / Select   | **usePositionRatings** — estrarre `fixtureIds` in variabile/memo e riutilizzarli in `queryKey`/`queryFn` per chiarezza e coerenza della cache key.                   | ⬆️ Media | ✔ Fatto   | —           |
| EX-015 | Derivazioni / Perf    | **usePositionRatings** — wrappare il calcolo `aggregated` in `useMemo` dipendente da `lineupsQuery.data` e `ratingsQuery.data` per evitare recompute inutili.        | ⬆️ Media | ✔ Fatto   | —           |
| EX-016 | Validation / Safety   | **usePositionRatings** — aggiungere controlli/Zod su `LineupRow`/`MatchRatingRow` (es. formato `formation_field`, rating > 0) per ignorare dati sporchi.             | ⬆️ Media | ✔ Fatto   | —           |
| EX-017 | Error / Observability | **usePositionRatings** — distinguere errori tra `lineupsQuery` e `ratingsQuery` (esporre o loggare separatamente) per debug più preciso.                             | ⬆️ Media | ✔ Fatto   | —           |
| EX-018 | API / Debug           | **usePositionRatings** — opzionalmente esporre `lineupsQuery` e `ratingsQuery` oltre a `data/isLoading/error` per maggiore controllo lato orchestratore.             | 🔽 Bassa | ✔ Fatto   | —           |
| EX-019 | i18n                  | **useProsCons** — sostituire stringhe hardcoded (titoli/descrizioni) con chiavi `t('player.synopsis.*')` per supportare localizzazione futura.                       | ⬆️ Media | ✔ Fatto   | —           |
| EX-020 | Validation / Safety   | **useProsCons** — aggiungere check espliciti `typeof value === 'number'` prima di usare `.toFixed()` o confronti, per evitare crash su dati null/sporchi.            | ⬆️ Media | ✔ Fatto   | —           |
| EX-021 | Domain Rules          | **useProsCons** — estrarre soglie (gol/assist, pass accuracy, sidelinedCount, ecc.) in una config centralizzata (`THRESHOLDS`) per tuning coerente.                  | ⬆️ Media | ✔ Fatto   | —           |
| EX-022 | UX / Ordering         | **useProsCons** — introdurre deduplicazione per `title` e ordinamento opzionale (es. pro più rilevanti in testa) per output più leggibile.                           | 🔽 Bassa | ✔ Fatto   | —           |
| EX-023 | API / Semantics       | **useProsCons** — aggiungere campo `id` stabile in `ProConItem` per facilitare test, analytics e mapping dei contenuti (oltre a title/description).                  | ⬆️ Media | ✔ Fatto   | —           |
| EX-024 | DX / Manutenibilità   | **useProsCons** — mantenere il `useMemo` dipendente da singoli campi usati di `opts` (es. `isGoalkeeper`, `sidelinedCount`) per evitare dipendenze implicite future. | 🔽 Bassa | ✔ Fatto   | —           |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: necessario per chiudere ciclo del refactor o blocca altre parti.
- ⬆️ Media: migliora stabilità, UX o manutenzione ma non blocca.
- 🔽 Bassa: nice‑to‑have, pianificabile in seguito.

---

## 🧩 Collegamenti

- **Summary:** `docs/SUMMARY/SUMM-0015-player-synopsis.md`
- **ADR:** `docs/ADR/ADR-0015-player-synopsis.md`
