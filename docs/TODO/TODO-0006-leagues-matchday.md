# Refactor — Extra TODO / Follow‑Up

Modulo / Area: Leagues Matchday
Refactor principale: `docs/SUMMARY/SUMM-0006-leagues-matchday.md`
Data: 2025-10-18
Autore/i: Team WinAlyze

---

## 📋 Attività pendenti / Extra TODO

| ID      | Categoria             | Descrizione                                                                                                                                                            | Priorità                                         | Stato    |
| ------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | -------- | ------- |
| EX‑LM1  | Testing               | Aggiungere test di errore sugli hooks (Supabase error)                                                                                                                 | ⬆️ Media                                         | ✔ Fatto  |
| EX‑LM2  | Testing               | Coprire LoadingState in uno smoke test                                                                                                                                 | ⬇️ Bassa                                         | ✔ Fatto  |
| EX‑LM3  | UX/Logica             | Considerare “giornata corrente” come in corso fino all’ultima partita (status in-progress)                                                                             | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM4  | Query / UX            | **useRounds / useDefaultRound / useFixtures** — Passare `AbortSignal` ai fetcher per annullare richieste in-flight su cambio lega o round.                             | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM5  | Guard / Enabled       | **useRounds / useDefaultRound / useFixtures** — Rafforzare `enabled` evitando cast (`as string`) e fetch prematuri senza `leagueId`/`round` pronti.                    | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM6  | Cache Strategy        | **useRounds / useDefaultRound / useFixtures** — Impostare caching adeguato: `staleTime/gcTime` → 24h per rounds, 10–30 min per defaultRound, 5–10 min per fixtures.    | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM7  | Data Shape / Sorting  | **useRounds / useFixtures** — Ordinare via `select` (rounds per numero, fixtures per kickoff) e restituire dati già pronti per la UI.                                  | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM8  | Validation / Zod      | **useRounds / useDefaultRound / useFixtures** — Validare i payload nei rispettivi fetcher con **Zod**, garantendo tipi coerenti e fallback sicuro in caso di mismatch. | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM9  | Logging / Hygiene     | **useRounds / useDefaultRound / useFixtures** — Spostare i log in `onSuccess` / `onError` con `{ leagueId, round, ms, count                                            | message }`; evitare log duplicati e disomogenei. | ⬆️ Media | ✔ Fatto |
| EX-LM10 | Prefetch Optimization | **useFixtures** — Prefetch dei round confinanti (precedente e successivo) tramite `queryClient.prefetchQuery` per navigazione istantanea.                              | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM11 | Hook Composition      | Creare hook composito **useMatchdayMatches(leagueId, round?)** che combina rounds, defaultRound e fixtures con stato unificato (`loading`, `error`, `refetch`).        | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM12 | Query / Key Strategy  | Ripulire chiavi `QK.*` eliminando placeholder come `'nil'` e generare chiavi solo con valori validi grazie a `enabled` condizionato.                                   | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM13 | Flags / Query         | Evitare fetch quando `isLeaguesMatchdayEnabled` è `false`: centralizzare `enabled` e propagarlo a `useRounds`, `useDefaultRound`, `useFixtures`.                       | 🔼 Alta                                          | ✔ Fatto  |
| EX-LM14 | Error / Retry         | In `MatchdayScreen`, estendere `ErrorView` per mostrare messaggi (in DEV) e fare retry coordinato di rounds + fixtures.                                                | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM15 | UX / EmptyState       | Passare messaggio esplicito a `EmptyState` quando non ci sono match per la giornata selezionata (no stato “muto”).                                                     | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM16 | A11y / Dropdown       | Migliorare accessibilità del selettore giornata: `accessibilityLabel` / `Hint` sul bottone round e `testID` dedicati per il dropdown.                                  | 🔽 Bassa                                         | ✔ Fatto  |
| EX-LM17 | UX / Fallback         | In `MatchdayMatches`, usare fallback sicuri per nomi squadre e punteggi per evitare `undefined` o testi vuoti in UI.                                                   | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM18 | Date / Safety         | Gestire `match.date` mancante/invalid in `MatchdayMatches` (evitare `Invalid Date`, mostrare `--:--` o label neutra).                                                  | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM19 | Locale / Format       | Estrarre formattazione giorno/orario da `MatchdayMatches` in helper condiviso (no `it-IT` hardcoded se in futuro multi-lingua/timezone).                               | 🔽 Bassa                                         | ✔ Fatto  |
| EX-LM20 | A11y / Testing        | Aggiungere `accessibilityLabel` e `testID` per header giorno e match card in `MatchdayMatches` per migliorare accessibilità ed E2E.                                    | ⬆️ Media                                         | ✔ Fatto  |
| EX-LM21 | TypeScript            | Utilizzare in tutto il modulo const SCOPE per alleggerire il codice                                                                                                    | 🔽 Bassa                                         | ✔ Fatto  |

---

## 🧭 Criteri di Priorità

- ⬆️ Media: migliora affidabilità e coerenza UX
- ⬇️ Bassa: nice‑to‑have

---

## 🧩 Collegamenti

- Summary: `docs/SUMMARY/SUMM-0006-leagues-matchday.md`
- ADR: `docs/ADR/ADR-0006-leagues-matchday.md`

---

## 📈 Stato generale

Completamento complessivo: 100%
Ultimo aggiornamento: 2025-11-17
