# REF-0009 Leagues Statistics — Extra / Follow‑Up

**Modulo / Area:** Leagues — Statistics
**Refactor principale:** `docs/SUMMARY/SUMM-0009-leagues-statistics.md`
**Data:** 2025‑10‑19
**Autore/i:** Engineering Team

> Attività extra post‑refactor o follow‑up facoltativi.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria             | Descrizione sintetica                                                                                                                                                            | Priorità                                | Stato    | Assegnato a |
| ------ | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | -------- | ----------- | --- |
| EX‑001 | Code Cleanup          | Spostare `formatPlayerName` in `src/shared/utils/format.ts`                                                                                                                      | ⬆️ Media                                | ✅ Fatto | —           |
| EX‑002 | Testing               | Aggiungere snapshot UI e asserzioni su callback di navigazione                                                                                                                   | ⬆️ Media                                | ✅ Fatto | —           |
| EX‑003 | Tooling               | Valutare `eslint-plugin-boundaries` a livello repository                                                                                                                         | 🔽 Bassa                                | ✅ Fatto | —           |
| EX-004 | Query / UX            | **useCategoryModal** — Passare `AbortSignal` a `fetchPlayerStatsByCategory({ ..., signal })` per annullare richieste quando l’utente cambia rapidamente categoria.               | ⬆️ Media                                | ✅ Fatto | —           |
| EX-005 | Query / Key Strategy  | **useCategoryModal** — Rendere la `queryKey` **primitiva e stabile**: `['leagues_statistics','league',leagueId,'category',field,'limit',20,'excludeGK',<bool>]`.                 | ⬆️ Media                                | ✅ Fatto | —           |
| EX-006 | Cache Strategy        | **useCategoryModal** — Impostare `staleTime = 30 min`, `gcTime = 24h`, `refetchOnWindowFocus: false`, `refetchOnReconnect: true` per riapertura modal istantanea.                | ⬆️ Media                                | ✅ Fatto | —           |
| EX-007 | Validation / Zod      | **useCategoryModal** — Validare/coercizzare nel fetcher con **Zod** (`PlayerStat[]`): numeri coerced, default sensati; fall-soft + log chiaro in caso di payload sporco.         | 🔼 Alta                                 | ✅ Fatto | —           |
| EX-008 | Logging / Hygiene     | **useCategoryModal** — Log in `onSuccess`/`onError` con `{ leagueId, field, ms, count \| message }`, misurando `t0` nel `queryFn`; rimuovere effetti di log duplicati.           | ⬆️ Media                                | ✅ Fatto | —           |
| EX-009 | Error / Surfacing     | **useCategoryModal** — Esporre `errorMessage` + `rawError` per UI e debug; gestire fallback user-facing nel modal.                                                               | ⬆️ Media                                | ✅ Fatto | —           |
| EX-010 | Prefetch / Intent     | **useCategoryModal** — Aggiungere `prefetchQuery` on-press/on-focus del pulsante “Mostra tutto”, così l’apertura del modal è immediata.                                          | ⬆️ Media                                | ✅ Fatto | —           |
| EX-011 | Domain Rules          | **useCategoryModal** — Centralizzare regola `excludeGK` in mappa `CATEGORY_EXCLUDE_GK[field]` per evitare condizioni hard-coded e facilitare estensioni future.                  | ⬆️ Media                                | ✅ Fatto | —           |
| EX-012 | Query / Abort         | **useLeagueStatistics** — Passare `AbortSignal` a `fetchPlayerStatsByCategory({ ..., signal })` per annullare tutte le richieste in-flight su cambio lega.                       | ⬆️ Media                                | ✅ Fatto | —           |
| EX-013 | Query / Cache Reuse   | **useLeagueStatistics** — Fan-out su chiavi per categoria (`ensureQueryData`) per permettere cache condivisa col modal `useCategoryModal` e tollerare errori parziali.           | 🔼 Alta                                 | ✅ Fatto | —           |
| EX-014 | Cache Strategy        | **useLeagueStatistics** — Impostare `staleTime = 30 min`, `gcTime = 24h`, `refetchOnWindowFocus: false`, `refetchOnReconnect: true` per migliorare UX mobile e ridurre traffico. | ⬆️ Media                                | ✅ Fatto | —           |
| EX-015 | Validation / Zod      | **useLeagueStatistics** — Validare/coercizzare nel fetcher con **Zod** (`PlayerStat[]`): conversione numerica (`z.coerce.number()`), default 0, log in caso di dati incompleti.  | 🔼 Alta                                 | ✅ Fatto | —           |
| EX-016 | Logging / Hygiene     | **useLeagueStatistics** — Spostare log in `onSuccess`/`onError`, con misurazione `t0` e payload `{ leagueId, durationMs, perCategoryCounts, total }`.                            | ⬆️ Media                                | ✅ Fatto | —           |
| EX-017 | Query / Enabled Guard | **useLeagueStatistics** — Applicare `enabled: !!leagueId` per evitare chiamate premature o errori con parametri non valorizzati.                                                 | ⬆️ Media                                | ✅ Fatto | —           |
| EX-018 | Prefetch / UX         | **useLeagueStatistics** — Prefetch categorie principali (“Gol”, “Assist”, “Valutazione”) al focus o scroll, per ridurre i tempi di caricamento percepiti.                        | ⬆️ Media                                | ✅ Fatto | —           |
| EX-019 | Query / Concurrency   | **useLeagueStatistics** — Limitare la concorrenza a 3-4 fetch simultanee su reti lente per migliorare stabilità e consumi (scheduler locale o PromisePool).                      | 🔽 Bassa                                | ✅ Fatto | —           |
| EX-020 | Query / Key Stability | **useLeagueStatistics** — Evitare oggetti nelle `queryKey` (es. `{ limit: 20 }`): usare solo valori primitivi (`'limit', 20, 'excludeGK', true                                   | false`) per garantire caching coerente. | ⬆️ Media | ✅ Fatto    | —   |
| EX-021 | Error / Surfacing     | **useLeagueStatistics** — Esporre `rawError` e opzionale `failedCategories` per diagnosticare errori parziali (es. solo “Dribbling” fallito).                                    | ⬆️ Media                                | ✅ Fatto | —           |

---

## 🧭 Criteri di Priorità

- 🔼 Alta: necessario per chiudere il ciclo del refactor o blocca altre parti.
- ⬆️ Media: migliora stabilità, UX o manutenzione ma non blocca.
- 🔽 Bassa: nice‑to‑have, pianificabile in seguito.

---

## 🧩 Collegamenti

- **Refactor principale:** `docs/SUMMARY/SUMM-0009-leagues-statistics.md`
- **ADR:** `docs/ADR/ADR-0009-leagues-statistics.md`

---

## 📈 Stato generale

**Completamento complessivo:** 100%
**Ultimo aggiornamento:** 2025‑10‑19
