# Refactor — Extra / Follow‑Up: Homepage / Duels (Refactor n. 2)

**Modulo / Area:** homepage / Duels
**Refactor principale:** `docs/SUMMARY/SUMM-0002-homepage-duels.md`
**Data:** 2025‑11‑03
**Autore/i:** Team WinAlyze

> Attività extra post‑refactor per completare e potenziare il lavoro sul modulo Duels.

---

## 🎯 Scopo del documento

Tracciare miglioramenti e cleanup non inclusi nel refactor principale, con priorità e stato.

---

## 📋 Attività pendenti / Extra TODO

| ID       | Categoria              | Descrizione sintetica                                                                                                                                              | Priorità                                                               | Stato                                     |
| -------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | ----------------------------------------- | ------------------ |
| EX‑CT‑01 | Testing                | Aggiungere test E2E Detox “smoke”: wizard → selezione 2 team → ad‑hoc                                                                                              | 🔼 Alta                                                                | ☐ Sospeso                                 |
| EX‑CT‑02 | Docs                   | Aggiornare README/Refactor rimuovendo note temporanee quando enforcement globale                                                                                   | ⬆️ Media                                                               | ☐ Sospeso                                 |
| EX‑CT‑03 | CI                     | Valutare estensione CI modulare ad altri moduli con stesso pattern                                                                                                 | ⬆️ Media                                                               | ☐ Sospeso                                 |
| EX‑CT‑04 | Analytics              | Collegare PostHog SDK reale (sostituire wrapper no‑op)                                                                                                             | ⬆️ Media                                                               | ☐ Sospeso                                 |
| EX-CT-05 | Guard / Domain         | **useCompareFlow** — Invarianti: impedire avanzamento/azioni se mancano prerequisiti dello step (es. niente step 4 senza `homeTeam`).                              | 🔼 Alta                                                                | ✔ Fatto 2025-11-13                        |
| EX-CT-06 | UX / Idempotence       | **useCompareFlow** — Idempotenza: se si riseleziona la stessa lega/squadra non fare reset né cambio step (no-op gentile).                                          | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-07 | State / Consistency    | **useCompareFlow** — Reset a cascata: cambio `homeLeague` → azzera `homeTeam`, `awayLeague`, `awayTeam` e riallinea step coerentemente.                            | 🔼 Alta                                                                | ✔ Fatto 2025-11-13                        |
| EX‑CT‑08 | Data Shape / Filtering | **useCompareFlow** — **home ≠ away via filtro**: nello step 4 nascondere la squadra selezionata in home (Inter in home → Inter non visibile in away)               | 🔼 Alta                                                                | ✔ Fatto 2025-11-13                        |
| EX-CT-09 | Architecture           | **useCompareFlow** — Migrare a `useReducer` con azioni tipizzate (SELECT\_\* / NEXT / PREV / GOTO / SWAP / RESET_ALL) e transizioni atomiche.                      | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-10 | API / DX               | **useCompareFlow** — Esporre `canNext`, `canPrev`, `nextDisabledReason`, `isComplete` per semplificare la UI (bottoni e messaggi).                                 | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-11 | UX / Actions           | **useCompareFlow** — Aggiungere `resetAll()` e `swapTeams()` (swap solo se entrambi i lati completi; resta su step riepilogo).                                     | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-12 | Docs / Naming          | **useCompareFlow** — Mappa `STEP` nominale (es. `HomeLeague:1`, `HomeTeam:2`, `AwayLeague:3`, `AwayTeam:4`, `Summary:5`) per leggibilità.                          | 🔽 Bassa                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-13 | Analytics              | **useCompareFlow** — Tracciare `Compare.Step.Changed` e selezioni (`HomeLeague/Team`, `AwayLeague/Team`) con payload minimo (ids).                                 | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-14 | Query / Key Strategy   | **useLeaguesList** — Includere contesto `{ side: 'home'                                                                                                            | 'away' }`nella`queryKey` per cache distinte tra step 1 e 3 del wizard. | ⬆️ Media                                  | ✔ Fatto 2025-11-13 |
| EX-CT-15 | Query / UX             | **useLeaguesList** — Passare `AbortSignal` a `fetchLeagues({ signal })` per annullare richieste in caso di cambio step/tab.                                        | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-16 | Cache Strategy         | **useLeaguesList** — Impostare cache lunga (`staleTime = 24h`, `gcTime = 24h`) e policy `refetchOnWindowFocus: false`, `refetchOnReconnect: true`                  | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-17 | Data Shape / Sorting   | **useLeaguesList** — Ordinare via `select` per nome (`a.name.localeCompare(b.name)`) e deduplicare se necessario.                                                  | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-18 | Validation / Safety    | **useLeaguesList** — Validazione runtime con **Zod** per schema `League[]`; fallback sicuro in caso di payload incompleto.                                         | ⬆️ Media                                                               | ✔ Fatto (già presente fetcher) 2025-11-13 |
| EX-CT-19 | Logging / Hygiene      | **useLeaguesList** — Spostare log in `onSuccess` / `onError` al posto dell’`useEffect` per evitare duplicati e mantenere `ms` consistente.                         | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-20 | Guard / Enabled        | **useLeaguesList** — Forzare condizione `enabled: Boolean(enabled)` per evitare fetch accidentali se il flag non è pronto.                                         | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-21 | Query / UX             | **useResolveFixture** — Passare `AbortSignal` al fetcher (`resolveUpcomingFixtureId({ ..., signal })`) per annullare richieste in-flight.                          | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-22 | Cache Strategy         | **useResolveFixture** — Aumentare `staleTime` a **10 min** e impostare `retry: 1` per caching più gentile durante il wizard.                                       | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-23 | Logging / Hygiene      | **useResolveFixture** — Usare `onSuccess`/`onError` con payload `{ homeTeamId, awayTeamId, leagueId, ms }`, evitando duplicati e log rumorosi.                     | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-24 | Types / Input          | **useResolveFixture** — Normalizzare gli **input** (tipi coerenti `string` o `number`) ed evitare cast ridondanti all’interno del `queryFn`.                       | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-25 | Validation / Zod       | **useResolveFixture** — Validare la **risposta nel fetcher** con **Zod** (`resolveUpcomingFixtureId`): garantire `number \| null`; propagare errori significativi. | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-26 | Query / UX             | **useTeamsByLeague** — Passare `AbortSignal` al fetcher (`fetchTeamsByLeague(leagueId, { signal })`) per annullare richieste in-flight su cambio lega/step.        | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-27 | Guard / Enabled        | **useTeamsByLeague** — Forzare `enabled: enabled && !!leagueId` per evitare fetch senza `leagueId` valido.                                                         | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-28 | Cache Strategy         | **useTeamsByLeague** — Impostare cache lunga: `staleTime = 24h`, `gcTime = 24h`, `refetchOnWindowFocus: false`, `refetchOnReconnect: true`.                        | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-29 | Data Shape / Sorting   | **useTeamsByLeague** — Ordinare via `select` per **nome** (es. `a.name.localeCompare(b.name)`) e restituire array già pronto per la UI.                            | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-30 | Validation / Zod       | **useTeamsByLeague** — Validare il payload **nel fetcher** con **Zod** (`Team[]` coerente); loggare mismatch e fail-soft per record non conformi.                  | ⬆️ Media                                                               | ✔ Fatto (già presente parse) 2025-11-13   |
| EX-CT-31 | Logging / Hygiene      | **useTeamsByLeague** — Spostare i log in `onSuccess` / `onError` con `{ leagueId, ms, count                                                                        | message }`; rimuovere `useEffect` rumoroso.                            | ⬆️ Media                                  | ✔ Fatto 2025-11-13 |
| EX-CT-32 | Query / Key Strategy   | **useTeamsByLeague** — (Opz.) includere contesto wizard nella chiave: `byLeague({ leagueId, side: 'home'                                                           | 'away' })` per cache distinte step 2/4.                                | ⬆️ Media                                  | ✔ Fatto 2025-11-13 |
| EX-CT-33 | Data Safety            | Normalizzare `leaguesQ.data` / `teamsQ.data` a `[]` in `CompareTeamsScreen` per evitare crash su `.length` durante loading/disabled.                               | 🔼 Alta                                                                | ✔ Fatto 2025-11-13                        |
| EX-CT-34 | Error / Safety         | Mappare `leaguesQ.error` / `teamsQ.error` in una `errorMessage` sicura (stringa) prima di passarla a `ErrorView`.                                                  | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-35 | UX / i18n              | Aggiungere fallback testuali alle chiavi `wizard.step*` e messaggi wizard per evitare titoli vuoti se manca una traduzione.                                        | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-36 | A11y / Wizard          | Migliorare accessibilità per header back e indicatori step (label descrittivi, role) nel wizard di `CompareTeamsScreen`.                                           | 🔽 Bassa                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-37 | Code Hygiene           | Estrarre rendering degli step (1/3 e 2/4) in funzioni/helper interni per ridurre duplicazione e facilitare manutenzione futura.                                    | 🔽 Bassa                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-38 | A11y / Grid            | Aggiungere `accessibilityRole` e `accessibilityLabel` espliciti in `LeagueGrid`/`TeamGrid` per migliorare la navigazione con screen reader.                        | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-39 | UX / Fallback          | Gestire fallback testuali per `name` mancante in `LeagueGrid`, `TeamGrid` e `Confirmation` per evitare celle vuote.                                                | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-40 | A11y / Confirm CTA     | In `Confirmation`, migliorare il tasto principale con label descrittiva (`Conferma e vai al confronto`) e `accessibilityRole="button"`.                            | 🔽 Bassa                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-41 | A11y / Error State     | In `ErrorView`, usare `accessibilityRole="alert"` e normalizzare `message` per gestire valori non stringa.                                                         | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-42 | UX / Loading           | In `LoadingState`, aggiungere `flex: 1` quando usato come stato full-screen per centratura verticale coerente.                                                     | 🔽 Bassa                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-43 | TypeScript             | Utilizzare in tutto il modulo const SCOPE per alleggerire il codice                                                                                                | 🔽 Bassa                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-44 | Theme / Tokens         | Consolidare `ON_DARK` e effetti `GLASS` nel tema centrale una volta richiesti da altri moduli (evitare duplicazioni locali).                                       | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |
| EX-CT-45 | Types / Zod            | Migrare a `z.infer` rimuovendo interfacce manuali quando gli stub Zod saranno eliminati e tipizzazione runtime completa disponibile.                               | ⬆️ Media                                                               | ✔ Fatto 2025-11-13                        |

## 🧭 Criteri di Priorità

- 🔼 Alta: necessario per chiudere il ciclo del refactor o blocca altre parti.
- ⬆️ Media: migliora stabilità/UX/manutenzione ma non blocca.

---

## 📅 Scadenze (opzionale)

| Attività | Deadline stimata | Note                      |
| -------- | ---------------- | ------------------------- |
| EX‑CT‑01 | 2025‑11‑15       | Test su emulatore Android |

---

## 🧩 Collegamenti

- **Summary:** `docs/SUMMARY/SUMM-0002-homepage-duels.md`
- **ADR:** `docs/ADR/ADR-0001-homepage-duels.md`

---

## 🪶 Note aggiuntive

La CI modulare permette merge sicuri del modulo anche con debito legacy presente. L’obiettivo è replicare il modello sui prossimi refactor.

---

## 📈 Stato generale

**Completamento complessivo:** 98% (tutte le task tranne EX-CT-01..04 sospese)
**Ultimo aggiornamento:** 2025‑11‑03
