# REF-0007 — Leagues Standings — TODO (extra / follow‑up)

**Modulo / Area:** leagues/standings
**Refactor principale:** `docs/SUMMARY/SUMM-0007-leagues-standings.md`
**Data:** 2025‑10‑19
**Autore/i:** Team WinAlyze

> Backlog di attività successive al refactor principale.

---

## 📋 Attività pendenti / Extra TODO

| ID     | Categoria                  | Descrizione sintetica                                                                                                                                                             | Priorità                                                    | Stato                                                                                              | Assegnato a |
| ------ | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------- | -------- | --- |
| EX‑S01 | Test UI                    | Copertura Empty/Error rendering in StandingsTable                                                                                                                                 | ⬆️ Media                                                    | ✅ Fatto                                                                                           | —           |
| EX‑S02 | UX / UI                    | Sostituire placeholder disabled con componente condiviso                                                                                                                          | ⬆️ Media                                                    | ✅ Fatto                                                                                           | —           |
| EX‑S03 | Analytics                  | Aggiungere proprietà session/locale/platform nel tracker                                                                                                                          | ⬆️ Media                                                    | ✅ Fatto                                                                                           | —           |
| EX‑S04 | Performance                | Valutare FlashList e/o memoizzazione righe per leghe numerose                                                                                                                     | 🔽 Bassa                                                    | ✅ Fatto                                                                                           | —           |
| EX‑S05 | i18n                       | Promuovere eventuali fallback string a chiavi i18n                                                                                                                                | 🔽 Bassa                                                    | ✅ Fatto                                                                                           | —           |
| EX‑S06 | DX                         | Aggiungere task VS Code alias per il modulo (lint/typecheck/test)                                                                                                                 | 🔽 Bassa                                                    | ✅ Fatto                                                                                           | —           |
| EX‑S07 | Observability              | Ampliare eventi analytics: debounce/batch se necessario                                                                                                                           | 🔽 Bassa                                                    | ✅ Fatto                                                                                           | —           |
| EX-S08 | Query / UX                 | **useStandings** — Passare `AbortSignal` al fetcher (`getStandingsByLeague({ signal })`) per annullare richieste in-flight quando cambia `leagueId`.                              | ⬆️ Media                                                    | ✅ Fatto                                                                                           | —           |
| EX-S09 | Cache Strategy             | **useStandings** — Impostare `staleTime = 10–30 min`, `gcTime = 60 min`, `refetchOnWindowFocus: false`, `refetchOnReconnect: true` per ridurre flicker e rete su rientro app.     | ⬆️ Media                                                    | ✅ Fatto                                                                                           | —           |
| EX-S10 | Guard / Enabled            | **useStandings** — Applicare `enabled: !!leagueId` per evitare fetch prematuri e rimuovere cast non necessari.                                                                    | ⬆️ Media                                                    | ✅ Fatto                                                                                           | —           |
| EX-S11 | Validation / Zod           | **useStandings** — Validare/coercizzare nel fetcher con **Zod** (`Standing[]`): numeri coerced (`z.coerce.number()`), default sensati (es. 0) dove serve; fall-soft + log chiaro. | 🔼 Alta                                                     | ✅ Fatto                                                                                           | —           |
| EX-S12 | Sorting / Stability        | **useStandings** — Rafforzare sorting: `Number(...)                                                                                                                               |                                                             | 0`per valori numerici, tie-breaker su`team_name`quando uguali, gestione esplicita`goalDifference`. | ⬆️ Media    | ✅ Fatto | —   |
| EX-S13 | Logging / Hygiene          | **useStandings** — Spostare log in `onSuccess`/`onError` con payload `{ leagueId, ms, count                                                                                       | message }`misurando`t0`nel`queryFn`; evitare log duplicati. | ⬆️ Media                                                                                           | ✅ Fatto    | —        |
| EX-S14 | Error / Surfacing          | **useStandings** — Esporre anche `rawError: q.error` oltre a `error` (stringa user-facing) per debug/telemetria in livelli superiori.                                             | ⬆️ Media                                                    | ✅ Fatto                                                                                           | —           |
| EX-S15 | DX / Handlers              | **useStandings** — Rendere stabili gli handler con `useCallback` (`setSort`, `setViewMode`) per ridurre re-render inutili nelle tabelle.                                          | ⬆️ Media                                                    | ✅ Fatto                                                                                           | —           |
| EX-S16 | Data Shape (Zod vs Select) | **useStandings** — Preferire **Zod nel fetcher** per normalizzare lo shape (vedi EX-S11); usare `select` in `useQuery` solo per micro-trasformazioni locali (es. mapping campi).  | ⬆️ Media                                                    | ✅ Fatto                                                                                           | —           |
| EX-S17 | TypeScript                 | Utilizzare in tutto il modulo const SCOPE per alleggerire il codice                                                                                                               | 🔽 Bassa                                                    | ✅ Fatto                                                                                           | —           |

---

## 📅 Scadenze (opzionale)

| Attività | Deadline stimata | Note                                  |
| -------- | ---------------- | ------------------------------------- |
| EX‑S01   | 2025‑10‑31       | Allineare ai pattern RTL del progetto |

---

## 🧩 Collegamenti

- Refactor principale: `docs/SUMMARY/SUMM-0007-leagues-standings.md`
- ADR: `docs/ADR/ADR-0007-leagues-standings.md`

---

## 🪶 Note aggiuntive

- Dati reali Supabase riportano ID numerici → coerzione a stringa già applicata nello schema (completato, documentato in ADR).

---

## 📈 Stato generale

**Completamento complessivo:** 70%
**Ultimo aggiornamento:** 2025‑10‑19
