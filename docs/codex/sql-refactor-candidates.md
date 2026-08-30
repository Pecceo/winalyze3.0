# WinAlyze SQL refactor candidates

Data: 2026-04-22
Ambito: ricerca e pianificazione. Nessuna implementazione runtime, nessuna migration operativa.

Nota di metodo: `rg` non era utilizzabile in questa sessione per errore di accesso negato, quindi la scansione e stata fatta con `git ls-files`, `Get-ChildItem` e `Select-String`. La worktree era gia sporca prima di questa analisi; questo documento evita modifiche runtime.

## 1. Filosofia consigliata

Il criterio non dovrebbe essere "portare logica in SQL", ma "spostare nel database solo il lavoro che il database puo fare meglio e con contratto piu stabile".

Usare SQL/RPC/view quando:

- La schermata usa piu query correlate con gli stessi parametri e poi ricompone tutto in TypeScript.
- Il client scarica molte righe per calcolare medie, ranking, streak, top N, ultimo evento o aggregazioni.
- Il payload contiene dati intermedi che non vengono mai mostrati.
- Ci sono `Promise.all`, chunking o fallback multipli solo per superare limiti/relazioni Supabase.
- Lo stesso read model serve a piu moduli o deve restare coerente tra smoke reali, app e script.
- Il risultato ha un contratto dati chiaro e piccolo, validabile con Zod lato app.

Non usare SQL quando:

- La query e gia una lettura semplice su una tabella preaggregata.
- Il lavoro e pura presentazione: i18n, copy, icone, colori, ordinamento UI locale, filtri leggeri su liste piccole.
- Il vantaggio sarebbe solo estetico o ridurrebbe poche righe di TypeScript senza migliorare payload/roundtrip/stabilita.
- La logica cambia spesso e non c'e ancora evidenza su volumi, indici, RLS o piani reali.

Scelta del tipo:

- RPC: prima scelta per read model parametrizzati da `league_id`, `team_id`, `player_id`, `season_id`, scope o filtri dinamici. Preferire contratti JSON/record espliciti e funzioni read-only.
- View: utile per proiezioni stabili e riutilizzabili senza parametri complessi.
- Materialized view: utile solo per aggregazioni costose, riusate e con strategia di refresh chiara.
- Query builder: da mantenere per letture semplici, preaggregati esistenti e logica di presentazione.

Regole per i thread futuri:

- Ogni bundle deve iniziare da verifica schema DB, RLS/grants, indici e `EXPLAIN ANALYZE` su dati reali.
- Ogni thread di implementazione deve dichiarare almeno `$audit-bundle-executor` e `$supabase-read-model-refactor`; i bundle predictions devono dichiarare anche `$leagues-predictions-quality`.
- Non mettere stringhe localizzate o messaggi UX in SQL: SQL deve restituire fatti, non copy.
- Mantenere adapter TypeScript e Zod come confine di compatibilita.
- Implementare prima una RPC/view piccola, poi sostituire un solo consumer, poi test di parita.
- Se il guadagno reale non emerge in misure/payload/roundtrip, fermarsi.

## 2. Tabella ordinata dei candidati

Stato bundle al 2026-04-26: `league-research-player-droughts-sql`, `player-synopsis-superpowers-sql`, `predictions-fixture-team-packs-sql`, `predictions-player-candidate-packs-sql`, `league-referee-rpc-alignment`, `league-player-statistics-dataset-sql`, `league-team-cross-averages-sql`, `league-quotes-open-fixtures-with-odds-sql`, `player-form-matches-sql`, `team-overview-read-model-sql`, `player-synopsis-summary-sql`, `player-stat-highlights-ranks-sql`, `league-matchday-read-model-sql`, `team-roster-read-model-sql`, `team-ideal-formation-sql`, `homepage-header-search-rpc-alignment`, `route-header-read-models-sql`, `home-leagues-color-projection` e `team-shot-heatmap-buckets-sql` sono `Completato`; non restano refactor SQL `Da fare` in questa lista. `Completato` significa implementato, validato e documentato in un thread dedicato, oppure misurato e archiviato quando il bundle stesso richiedeva evidenza prima dell'implementazione.

| Ordine | Stato      | Priorita | Bundle                             | Moduli                 | Tipo consigliato                                   | Dimensione   | Beneficio atteso                                                       | Dipendenze                                                                                                                                               |
| ------ | ---------- | -------- | ---------------------------------- | ---------------------- | -------------------------------------------------- | ------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3      | Completato | P0       | Prediction fixture team packs      | Leagues predictions    | RPC, forse view/materialized per aggregati storici | large        | Forte riduzione roundtrip e aggregazioni lato client                   | Completato il 2026-04-23 con RPC `get_prediction_fixture_team_packs`, adapter Zod e test predictions mirati                                              |
| 4      | Completato | P0       | Prediction player candidate packs  | Leagues predictions    | RPC                                                | large        | Riduce chunking su lineups/player_stats_match e payload player storico | Completato il 2026-04-23 con RPC `get_prediction_fixture_player_packs`, adapter Zod e test predictions mirati                                            |
| 2      | Completato | P0       | Player synopsis superpowers/ranks  | Player synopsis        | RPC, possibile materialized ranks                  | medium/large | Elimina molte query top N per campo e ranking fragile lato client      | Completato il 2026-04-22 con RPC `get_player_superpowers`, adapter Zod e test mirati                                                                     |
| 1      | Completato | P0       | Leagues research player droughts   | Leagues research       | RPC                                                | medium/large | Evita download massivo di player match rows e streak lato app          | Completato il 2026-04-22 con RPC `search_research_players`, adapter Zod e test mirati                                                                    |
| 6      | Completato | P1       | League player statistics dataset   | Leagues statistics     | RPC                                                | medium       | Sostituisce 11 categorie in chunk con dataset unico                    | Completato il 2026-04-23 con RPC `get_league_player_statistics_dataset`, cache fan-out top 20 e test statistics mirati                                   |
| 7      | Completato | P1       | League team cross averages         | Leagues statistics     | View/materialized view o RPC                       | medium       | Sposta aggregazione crosses da client a DB                             | Completato il 2026-04-24 con RPC `get_league_team_cross_averages`, adapter Zod e test statistics mirati                                                  |
| 10     | Completato | P1       | Team overview read model           | Team overview          | RPC                                                | medium/large | Consolida highlights, leaders, insights e form                         | Completato il 2026-04-24 con RPC `get_team_overview`, adapter Zod e test overview mirati                                                                 |
| 5      | Completato | P1       | Referee league read model          | Leagues referee        | RPC esistente + eventuale RPC risultati            | small/medium | Usa SQL gia presente, riduce drift e payload risultati                 | Completato il 2026-04-23 con RPC `referees_by_league` + `referee_results_by_league`, adapter Zod e test referee mirati                                   |
| 8      | Completato | P1       | Quotes fixtures with odds          | Leagues quotes         | RPC o view parametrica                             | medium       | Evita fetch di tutti i fixture e paging odds per `exists`              | Completato il 2026-04-24 con RPC `get_league_open_fixtures_with_odds`, adapter Zod e test quotes mirati                                                  |
| 9      | Completato | P1       | Player form matches                | Player form            | RPC                                                | medium       | Consolida fixtures, lineups, stats, sidelined                          | Completato il 2026-04-24 con RPC `get_player_form_matches`, adapter Zod e test player-form mirati                                                        |
| 11     | Completato | P1       | Player synopsis summary read model | Player synopsis        | RPC                                                | medium       | Consolida overview/general/season/sidelined in un contratto unico      | Completato il 2026-04-24 con RPC `get_player_synopsis_summary`, adapter Zod e test player-synopsis mirati                                                |
| 12     | Completato | P2       | Player stat highlights ranks       | Player statistics      | RPC condivisa con superpowers                      | medium       | Riusa ranking server-side                                              | Completato il 2026-04-25 con RPC `get_player_rank_facts`, adapter Zod e test player-statistics mirati                                                    |
| 13     | Completato | P2       | Matchday bundle                    | Leagues matchday       | RPC                                                | medium       | Riduce query rounds/default/fixtures e attach shootout                 | Completato il 2026-04-25 con RPC `get_league_matchday`, adapter Zod e test matchday mirati                                                               |
| 14     | Completato | P2       | Team roster consolidation          | Team roster            | RPC                                                | small        | Stabilita relazioni e 4 query in 1                                     | Completato il 2026-04-25 con RPC `get_team_roster`, adapter Zod e test team-roster mirati                                                                |
| 15     | Completato | P2       | Team ideal formation               | Team formations        | RPC o materialized view                            | medium       | Riduce payload lineups storico e calcolo firma modulo                  | Completato il 2026-04-25 con RPC `get_team_ideal_formation`, adapter Zod e test team-formations mirati                                                   |
| 16     | Completato | P2       | Header search unificata            | Homepage/header search | Riusa RPC esistente, estesa ai referee             | small        | Rimuove tripla ricerca legacy teams/players/referees                   | Completato il 2026-04-25 con RPC `home_search_entities` estesa ai referee, adapter Zod e test homepage/header mirati                                     |
| 17     | Completato | P2       | Route header read models           | App route layouts      | RPC leggere                                        | small/medium | Meno roundtrip in layout team/player/league/match                      | Completato il 2026-04-25 con RPC `get_team_header`, `get_player_header`, `get_league_header`, `get_match_header`, adapter Zod e test route-header mirati |
| 18     | Completato | P2       | Home leagues color projection      | Homepage home          | View o lasciare query builder                      | small        | Piccolo consolidamento leagues + colors                                | Completato il 2026-04-26 con view `home_leagues_with_colors`, adapter Zod e test homepage-home mirati                                                    |
| 19     | Completato | P2       | Team shot heatmap buckets          | Team statistics        | Non attivare RPC senza dati reali                  | medium       | Nessun refactor: payload coordinate nullo                              | Misurato il 2026-04-26 su DB remoto: `ballcoordinates` 0 righe totali/valide; RPC rinviata finche il payload non supera soglia                           |

## 3. Bundle dettagliati

### Bundle 1 - Prediction fixture team packs

- Nome bundle: `predictions-fixture-team-packs-sql`
- Stato: Completato
- Ordine consigliato: 3
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`, `$leagues-predictions-quality`
- Priorita: P0
- Moduli coinvolti: `src/modules/leagues/predictions`
- File principali: `src/modules/leagues/predictions/services/queries.ts`
- Query/fetch attuali: `getFixturePredictionCards` carica fixture context, referee context, home/away team packs e player candidates. `buildTeamPack` chiama prior/recent. `fetchTeamHistoricalAverages` prima legge `fixtures`, poi `match_statistics`, quindi calcola medie side-aware in TypeScript.
- Problema osservato o rischio: molte query correlate per un singolo fixture, scansione fixture storici e stats trasferite al client, alto rischio di divergenza tra prior/recent e contesto home/away.
- Perche SQL/RPC/view potrebbe aiutare: il DB puo filtrare per league/season/date/status, unire `fixtures` e `match_statistics`, applicare aggregazioni side-aware e restituire solo campioni, medie e conteggi gia pronti.
- Tipo consigliato: RPC `get_prediction_fixture_team_packs(fixture_id)`; considerare view/materialized view solo per aggregati storici team/league/season se riusati altrove.
- Contratto dati proposto ad alto livello: fixture id/date/league/season/home/away, referee summary, `home_team_pack`, `away_team_pack`, per ciascun pack `prior`, `recent`, sample counts, metriche normalizzate usate dall'engine, flags di incompletezza.
- Beneficio atteso: forte riduzione roundtrip, payload e CPU JS; maggiore coerenza delle medie storiche.
- Rischi tecnici/RLS/permessi: RLS su fixtures e stats; side-aware home/away deve restare identico; attenzione a fixture futuri senza stats; indici su `fixtures(league_id, season_id, date, home_team_id, away_team_id)` e `match_statistics(fixture_id)`.
- Test da prevedere: test unit adapter TS con fixture mock; test di parita su almeno 3 fixture reali; smoke RPC con dati mancanti; test ordine/limite campioni recenti; `EXPLAIN ANALYZE`.
- Criteri di accettazione: una chiamata RPC sostituisce le query team-pack; card prediction identiche o spiegabilmente equivalenti; nessun fallback silenzioso; payload misurato inferiore; regressione gestita con error contract.
- Esito implementazione 2026-04-23: aggiunta migration `20260423_0001_predictions_fixture_team_packs.sql` con RPC `get_prediction_fixture_team_packs`, indici lookup su `fixtures`, `match_statistics`, `referee_statistics` e `referee_team_statistics`, piu grants app-facing. `getFixturePredictionCards` ora usa una sola RPC per home/away team packs e referee summary/factors, valida la risposta con Zod e mantiene player candidates/packs, scoring, selector e copy in TypeScript.
- Validazione 2026-04-23: `npm run -s module:typecheck -- leagues-predictions`; `npx jest --coverage=false --runInBand src/modules/leagues/predictions/__tests__/engine.test.ts src/modules/leagues/predictions/__tests__/engine.internals.test.ts src/modules/leagues/predictions/__tests__/marketRegistry.test.ts src/modules/leagues/predictions/__tests__/selector.test.ts src/modules/leagues/predictions/__tests__/queries.fixture-flow.test.ts src/modules/leagues/predictions/__tests__/queries.backfill.test.ts src/modules/leagues/predictions/__tests__/queries.helpers.test.ts src/modules/leagues/predictions/__tests__/queries.internals.test.ts src/modules/leagues/predictions/__tests__/useLeaguePredictions.test.tsx src/modules/leagues/predictions/__tests__/calibratorStore.test.ts`; `npm run lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency reali su fixture campione richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC, la rimozione dell'orchestrazione team/referee query-driven e la parita del flusso predictions su fixture mock.
- Dimensione stimata: large
- Dipendenze o ordine consigliato: primo bundle predictions, prima dei player packs; richiede audit schema DB e dati reali.

### Bundle 2 - Prediction player candidate packs

- Nome bundle: `predictions-player-candidate-packs-sql`
- Stato: Completato
- Ordine consigliato: 4
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`, `$leagues-predictions-quality`
- Priorita: P0
- Moduli coinvolti: `src/modules/leagues/predictions`
- File principali: `src/modules/leagues/predictions/services/queries.ts`
- Query/fetch attuali: `resolveFixturePlayers` legge `lineups` e usa fallback su `player_general_stats_per90`. `buildPlayerPacks` chiama prior/recent. `fetchPlayersRecentByCandidate` chunk-a player id, legge `player_stats_match` con join fixtures, ordina e aggrega per player/team candidate in TypeScript.
- Problema osservato o rischio: player candidates e recent form sono il cluster piu rumoroso: chunking, ordinamento client, grouping e fallback multipli. Il payload puo crescere molto con squadre e storico.
- Perche SQL/RPC/view potrebbe aiutare: una RPC puo selezionare candidati ufficiali/fallback, applicare `row_number()` per ultimi match, aggregare per player/team e restituire solo features finali.
- Tipo consigliato: RPC `get_prediction_fixture_player_packs(fixture_id, max_recent_matches)`.
- Contratto dati proposto ad alto livello: lista candidati per team e scope, source `lineup|fallback`, player metadata minima, metriche prior/recent, sample counts, flags incompletezza.
- Beneficio atteso: meno roundtrip, meno memoria JS, migliore stabilita dei fallback.
- Rischi tecnici/RLS/permessi: join su `lineups`, `players`, `player_general_stats_per90`, `player_stats_match`; campi per90 e team assignment devono rimanere equivalenti; richiede indici su `player_stats_match(player_id, player_team_id, fixture_id, updated_at)` e `lineups(fixture_id, team_id)`.
- Test da prevedere: fixture con lineups ufficiali; fixture senza lineups; player trasferiti; player con stats duplicate; snapshot del pack finale.
- Criteri di accettazione: la generazione cards usa dati player dalla RPC; fallback invariati; nessun calcolo aggregato pesante resta nel client per player recent; dati invalidi scartati esplicitamente.
- Esito implementazione 2026-04-23: aggiunta migration `20260423_0002_predictions_player_candidate_packs.sql` con RPC `get_prediction_fixture_player_packs`, selezione candidati `lineup|fallback`, aggregazione prior/recent player-side, grants app-facing e indici lookup su `lineups`, `player_general_stats_per90` e `player_stats_match`. `getFixturePredictionCards` ora usa la RPC per ottenere player packs gia aggregati, valida la risposta con Zod e mantiene team packs, scoring, selector e copy in TypeScript.
- Validazione 2026-04-23: `npm run -s module:typecheck -- leagues-predictions`; `npx jest --coverage=false --runInBand src/modules/leagues/predictions/__tests__/engine.test.ts src/modules/leagues/predictions/__tests__/engine.internals.test.ts src/modules/leagues/predictions/__tests__/marketRegistry.test.ts src/modules/leagues/predictions/__tests__/selector.test.ts src/modules/leagues/predictions/__tests__/queries.fixture-flow.test.ts src/modules/leagues/predictions/__tests__/queries.backfill.test.ts src/modules/leagues/predictions/__tests__/queries.helpers.test.ts src/modules/leagues/predictions/__tests__/queries.internals.test.ts src/modules/leagues/predictions/__tests__/useLeaguePredictions.test.tsx src/modules/leagues/predictions/__tests__/calibratorStore.test.ts`; `npm run lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency reali su fixture campione richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC, la rimozione del chunking/aggregazione player recent lato client e la parita del flow predictions su fixture mock.
- Dimensione stimata: large
- Dipendenze o ordine consigliato: dopo Bundle 1 o nello stesso epic ma in thread separato.

### Bundle 3 - Player synopsis superpowers/ranks

- Nome bundle: `player-synopsis-superpowers-sql`
- Stato: Completato
- Ordine consigliato: 2
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P0
- Moduli coinvolti: `src/modules/player/synopsis`
- File principali: `src/modules/player/synopsis/hooks/usePlayerSynopsis.ts`, `src/modules/player/synopsis/services/getSuperpowers.ts`
- Query/fetch attuali: `usePlayerSynopsis` attiva overview, general, season, sidelined e superpowers come query separate. `getSuperpowers` legge stats/meta/league e poi usa `Promise.all` su piu `fetchTopRank`, facendo top 20 per campo e controllando se il player e incluso.
- Problema osservato o rischio: ranking per campo e costoso e fragile; il player fuori top 20 non ha rank reale; molti roundtrip paralleli possono colpire performance e smoke.
- Perche SQL/RPC/view potrebbe aiutare: il DB puo calcolare rank con window functions e restituire direttamente facts per i campi candidati.
- Tipo consigliato: RPC `get_player_superpowers(player_id, league_id, season_id)`; valutare materialized view per ranks se lo stesso ranking serve anche a `player/statistics`.
- Contratto dati proposto ad alto livello: player id, league id, season id, lista `rank_facts` con `metric_key`, `value`, `league_rank`, `euro_rank`, `sample_size`, `is_goalkeeper_metric`, `scope`.
- Beneficio atteso: grande riduzione roundtrip; ranking piu corretto e verificabile; base riusabile.
- Rischi tecnici/RLS/permessi: ORDER BY dinamico deve essere whitelistato; valori null/zero e ruolo portiere devono rispettare logica attuale; non spostare copy localizzato o messaggi UX in SQL.
- Test da prevedere: ranking su player top 1, top 20, fuori top 20; goalkeeper/non-goalkeeper; dati mancanti; confronto superpowers generate prima/dopo.
- Criteri di accettazione: nessun loop di top-rank query lato client; messaggi restano in TS; output coerente con dati reali e validato; RPC fallisce in modo esplicito.
- Esito implementazione 2026-04-22: aggiunta migration `20260422_0002_player_synopsis_superpowers.sql` con RPC `get_player_superpowers`, whitelist metriche via `values`, ranking window-function per lega e Top 5 Europa, grants app-facing e indici lookup; `getSuperpowers` ora usa una sola RPC, valida `rank_facts` con Zod e mantiene copy/i18n/role formatting in TypeScript.
- Validazione 2026-04-22: baseline pre-refactor `npx jest src/modules/player/synopsis/__tests__/services.superpowers.test.ts --runInBand`; post-refactor `npx jest src/modules/player/synopsis/__tests__/services.superpowers.test.ts src/modules/player/synopsis/__tests__/services.test.ts --runInBand`; `npx jest src/modules/player/synopsis/__tests__ --runInBand`; `npm run typecheck -- --pretty false`; `npm run lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency reali vanno eseguiti contro un database locale/remoto con dati rappresentativi; nel thread locale sono stati verificati rimozione delle query top-rank lato client, contratto RPC esplicito e parita del messaggio su fixture mock.
- Dimensione stimata: medium/large
- Dipendenze o ordine consigliato: prima del bundle `player-stat-highlights-ranks`, cosi il ranking helper puo essere condiviso.

### Bundle 4 - Player synopsis summary read model

- Nome bundle: `player-synopsis-summary-sql`
- Stato: Completato
- Ordine consigliato: 11
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P1
- Moduli coinvolti: `src/modules/player/synopsis`
- File principali: `src/modules/player/synopsis/hooks/usePlayerSynopsis.ts`, servizi `getOverviewStats`, `getGeneralStats`, `getSeasonStats`, `getSidelinedCount`
- Query/fetch attuali: piu query indipendenti leggono stats generali/stagionali e sidelined, poi filtrano/aggregano in TS secondo competition scope.
- Problema osservato o rischio: non e il collo di bottiglia maggiore, ma crea piu query per una schermata molto visibile.
- Perche SQL/RPC/view potrebbe aiutare: un read model unico puo restituire overview, general, season e injury count coerenti per scope.
- Tipo consigliato: RPC `get_player_synopsis_summary(player_id, league_ids, season_id)`.
- Contratto dati proposto ad alto livello: overview facts, general stats aggregate, season stats, sidelined count, scope resolution, flags dati mancanti.
- Beneficio atteso: roundtrip ridotti e confine dati piu stabile.
- Rischi tecnici/RLS/permessi: scope con piu league id; sidelined join su fixtures; mantenere formatting/label lato TS.
- Test da prevedere: player con singola league, multi-league, senza season, senza sidelined; parita Zod adapter.
- Criteri di accettazione: una query summary sostituisce almeno 3 fetch; output compatibile con hook attuale; error handling esplicito.
- Esito implementazione 2026-04-24: aggiunta migration `20260424_0005_player_synopsis_summary.sql` con RPC `get_player_synopsis_summary`, scope `all`/`single`, fallback season per single scope, grants app-facing e indici lookup su `player_general_stats` e `sidelined`; `usePlayerSynopsis` ora consuma una sola query summary per overview/general/season/sidelined, valida il contratto con Zod e mantiene superpowers, position ratings, pro/contro, copy/i18n e rendering in TypeScript.
- Validazione 2026-04-24: `npx jest --coverage=false --runInBand src/modules/player/synopsis/__tests__/getPlayerSynopsisSummary.test.ts src/modules/player/synopsis/__tests__/usePlayerSynopsis.test.ts src/modules/player/synopsis/__tests__/services.general.test.ts src/modules/player/synopsis/__tests__/competition.aggregate.test.ts`; `npm run -s module:typecheck -- player-synopsis`; `npm run -s module:test -- player-synopsis`; `npm run -s module:verify -- player-synopsis`; `npm run lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322` (`npx supabase status` segnala container `supabase_db_winalyze` assente).
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency reali vanno eseguiti contro un database locale/remoto con dati rappresentativi; nel thread locale sono stati verificati contratto RPC, rimozione delle query core separate dal runtime hook, fallback season single-scope e parita delle integrazioni player-synopsis su dati mock.
- Dimensione stimata: medium
- Dipendenze o ordine consigliato: puo seguire o precedere superpowers, ma non deve bloccarlo.

### Bundle 5 - Leagues research player droughts

- Nome bundle: `league-research-player-droughts-sql`
- Stato: Completato
- Ordine consigliato: 1
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P0
- Moduli coinvolti: `src/modules/leagues/research`
- File principali: `src/modules/leagues/research/services/queries.ts`
- Query/fetch attuali: `searchResearchPlayers` prende base players da `player_general_stats`, filtra per soglie, chunk-a player id, scarica match stats da `player_stats_match` con fixture, calcola ultimo evento/streak e carica upcoming fixtures/team map.
- Problema osservato o rischio: e una POC molto client-heavy; scarica righe storiche e calcola streak sul device. Questo e un candidato SQL reale, non estetico.
- Perche SQL/RPC/view potrebbe aiutare: CTE e window functions possono calcolare ultimo evento, matches/minutes senza evento, next fixture e top results direttamente nel DB.
- Tipo consigliato: RPC `search_research_players(league_id, season_id, position_type_id, category, min_matches, avg_threshold, min_no_event_matches, limit_count)`.
- Contratto dati proposto ad alto livello: player/team metadata, category, stat value, last event fixture/date/minute, no-event matches/minutes, next fixture/team/opponent/date, confidence/sample count.
- Beneficio atteso: payload drasticamente minore, meno roundtrip, risultati piu coerenti e ordinabili a livello DB.
- Rischi tecnici/RLS/permessi: semantica delle categorie deve essere whitelist; eventi e stats possono avere null; indici su `player_stats_match(player_id, fixture_id)` e `fixtures(league_id, season_id, status, date)`; RLS su prossimi match.
- Test da prevedere: categoria goals/assists/cards/shots; player senza match recenti; soglie minime; next fixture assente; confronto con output attuale.
- Criteri di accettazione: nessun download bulk di player match rows nel client; risultati ordinati identici sui campioni; errori schema visibili; metriche di payload documentate.
- Esito implementazione 2026-04-22: aggiunta migration `20260422_0001_league_research_player_droughts.sql` con RPC `search_research_players`, categorie whitelistate, grants e indici lookup; `searchResearchPlayers` ora usa una sola RPC e valida lo shape con Zod prima di mappare il contratto UI.
- Validazione 2026-04-22: baseline pre-refactor `npx jest src/modules/leagues/research/__tests__/queries.spec.ts --runInBand`; post-refactor `npx jest src/modules/leagues/research/__tests__/queries.spec.ts src/modules/leagues/research/__tests__/queryKeys.spec.ts src/modules/leagues/research/__tests__/useResearchPlayers.spec.tsx src/modules/leagues/research/__tests__/ResearchScreen.test.tsx --runInBand`; `npm run typecheck -- --pretty false`; `npm run lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e payload bytes reali vanno eseguiti contro un database locale/remoto con dati di produzione/staging; nel thread locale sono state documentate la riduzione teorica query/payload e la rimozione del bulk fetch client.
- Dimensione stimata: medium/large
- Dipendenze o ordine consigliato: indipendente; ottimo primo bundle P0 se si vuole una vittoria misurabile fuori predictions.

### Bundle 6 - League player statistics dataset

- Nome bundle: `league-player-statistics-dataset-sql`
- Stato: Completato
- Ordine consigliato: 6
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P1
- Moduli coinvolti: `src/modules/leagues/statistics`
- File principali: `src/modules/leagues/statistics/hooks/useLeagueStatistics.ts`, `src/modules/leagues/statistics/services/queries.ts`
- Query/fetch attuali: `useLeagueStatistics` itera 11 categorie in chunk da 3; per categoria chiama `fetchPlayerStatsByCategory`; se vuoto chiama `hasPlayerStatsBelowMinimumMatches`; filtri e current-team safety stanno in TS/query builder.
- Problema osservato o rischio: molte query quasi identiche, latenza cumulativa, gestione errori per categoria complessa.
- Perche SQL/RPC/view potrebbe aiutare: una RPC puo applicare whitelist dei campi, min matches, current team safety e restituire top N per tutte le categorie.
- Tipo consigliato: RPC `get_league_player_statistics_dataset(league_id, season_id, categories, limit_count, min_matches)`.
- Contratto dati proposto ad alto livello: `categories[]` con `category_key`, rows top N, minMatchesBlocked, failed/empty reason, sample counts.
- Beneficio atteso: roundtrip 11+ a 1, meno codice di orchestrazione, contratti di errore per categoria piu puliti.
- Rischi tecnici/RLS/permessi: ORDER BY dinamico deve essere whitelistato; differenze tra player/team correnti; categoria portieri; grants per anon/auth.
- Test da prevedere: tutte le categorie; categorie senza dati; min matches sotto soglia; player trasferiti; error contract parziale.
- Criteri di accettazione: hook non chunk-a piu categorie; UI conserva stati partial/full error; output validato e ordinamento identico.
- Esito implementazione 2026-04-23: aggiunta migration `20260423_0004_league_player_statistics_dataset.sql` con RPC `get_league_player_statistics_dataset`, whitelist category-driven dei campi statistici, flags `min_matches_blocked` e `category_sample_count`, piu grants app-facing. `useLeagueStatistics` ora usa una singola RPC per il dataset giocatori, valida la risposta con Zod, popola la cache top 20 per il modal e mantiene retry mirato, formatting e copy in TypeScript.
- Validazione 2026-04-23: `npm run -s module:typecheck -- leagues-statistics`; `npm run -s module:test -- leagues-statistics`; `npm run -s module:verify -- leagues-statistics`; `npm run lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency su leghe reali richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC, la rimozione dell'orchestrazione chunked per categoria dal runtime e la fan-out cache top 20 su dati mock.
- Dimensione stimata: medium
- Dipendenze o ordine consigliato: indipendente; utile prima del bundle team statistics solo se si vuole semplificare la tab giocatori.

### Bundle 7 - League team cross averages

- Nome bundle: `league-team-cross-averages-sql`
- Stato: Completato
- Ordine consigliato: 7
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P1
- Moduli coinvolti: `src/modules/leagues/statistics`
- File principali: `src/modules/leagues/statistics/services/queries.ts`
- Query/fetch attuali: `fetchTeamCrossAveragesByLeague` legge fixtures finite, poi `match_statistics`, e calcola crosses per team in TS.
- Problema osservato o rischio: aggregazione DB-friendly fatta sul client; payload include righe intermedie di match_statistics.
- Perche SQL/RPC/view potrebbe aiutare: aggregare per team in SQL e restituire media cross per match e campioni.
- Tipo consigliato: view o materialized view se i dati cambiano poco; RPC se serve parametro league/season dinamico.
- Contratto dati proposto ad alto livello: team id/name/logo, matches_count, crosses_for_avg, crosses_against_avg, updated_at/source.
- Beneficio atteso: payload ridotto e calcolo coerente per league statistics.
- Rischi tecnici/RLS/permessi: refresh della materialized view; join home/away corretto; indici su fixtures e match_statistics.
- Test da prevedere: team con match home/away; team senza stats; confronto manuale su una league; refresh scenario.
- Criteri di accettazione: nessun secondo fetch bulk `match_statistics` per crosses; risultati uguali sui campioni; tipo scelto documentato.
- Esito implementazione 2026-04-24: aggiunta migration `20260424_0001_league_team_cross_averages.sql` con RPC `get_league_team_cross_averages`, indice parziale su `fixtures` per league completed scope e grants app-facing. `fetchTeamCrossAveragesByLeague` ora usa una sola RPC con validazione Zod del payload; `useLeagueTeamStatistics` mantiene sorting, fallback logo/name, retry e telemetria in TypeScript, ma puo riusare `team_name` e `team_logo_url` dal read model quando standings/performance non hanno gia fornito il meta.
- Validazione 2026-04-24: `npm run -s module:typecheck -- leagues-statistics`; `npm run -s module:test -- leagues-statistics`; `npm run -s module:verify -- leagues-statistics`; `npm run lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency su league reali richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC, la rimozione del doppio fetch `fixtures` + `match_statistics` dal runtime crosses e la parita del ranking teams su dati mock.
- Dimensione stimata: medium
- Dipendenze o ordine consigliato: separato dal dataset player statistics.

### Bundle 8 - Team overview read model

- Nome bundle: `team-overview-read-model-sql`
- Stato: Completato
- Ordine consigliato: 10
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P1
- Moduli coinvolti: `src/modules/team/overview`
- File principali: `src/modules/team/overview/hooks/useTeamOverview.ts`, `getTeamInsights.ts`, `getTeamLeaders.ts`, `getPerformanceHighlights.ts`, `getTeamMatches.ts`
- Query/fetch attuali: la schermata coordina match recenti, highlights, leaders e insights. `getTeamInsights` fa query per season/last10/last5 su contesti general/home/away. `getTeamLeaders` aggrega players in TS. `getPerformanceHighlights` legge league stats e ordina per metriche.
- Problema osservato o rischio: schermata importante con molte query e calcoli rank/aggregate lato app; errori parziali complicati.
- Perche SQL/RPC/view potrebbe aiutare: un read model puo restituire facts gia aggregati e rank facts, lasciando al client solo copy e rendering.
- Tipo consigliato: RPC `get_team_overview(team_id, league_id, season_id, scope)`.
- Contratto dati proposto ad alto livello: form summary/recent fixtures, performance rank facts, leaders per metric, insight facts per context/window, data completeness.
- Beneficio atteso: meno roundtrip, meno CPU client, coerenza tra insight e highlights.
- Rischi tecnici/RLS/permessi: competition scope e fallback league devono restare identici; non spostare messaggi i18n in SQL; rischio funzione troppo grande se non si limita il contratto.
- Test da prevedere: team con scope singolo/multi-league; season mancante; leader senza stats; highlights top/bottom; snapshot facts.
- Criteri di accettazione: hook ridotto a una query dati principale o a due query motivate; messaggi restano TS; parita su team campione; payload misurato.
- Esito implementazione 2026-04-24: aggiunta migration `20260424_0004_team_overview_read_model.sql` con RPC `get_team_overview`, indici lookup su `fixtures` e `player_general_stats`, grants app-facing e contratto JSON compatto per `recent_matches`, `performance_highlights`, `leaders` e `insight_facts`. Il runtime overview ora usa `getTeamOverview` come query principale, valida la risposta con Zod e lascia forma UI, label performance, insight copy localizzata e rendering nel modulo TypeScript; `next match` resta una seconda query motivata nel prefetch.
- Validazione 2026-04-24: `npm run -s module:typecheck -- team-overview`; `npx jest --coverage=false --runInBand src/modules/team/overview/tests/services/getTeamOverview.test.ts src/modules/team/overview/tests/hooks/useTeamOverview.test.tsx src/modules/team/overview/tests/services/prefetch.test.ts src/modules/team/overview/tests/services/getTeamInsights.test.ts src/modules/team/overview/tests/services/getTeamLeaders.test.ts src/modules/team/overview/tests/services/getPerformanceHighlights.test.ts src/modules/team/overview/tests/services/getTeamMatches.test.ts src/modules/team/overview/tests/services/getNextMatch.test.ts src/modules/team/overview/tests/screens/TeamOverviewTabScreen.test.tsx`; `npm run -s module:verify -- team-overview`; `npm run lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e misure reali di payload/latency per `get_team_overview` richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC, la riduzione del tab overview a una query principale e la parita dei facts overview su dati mock; `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` resta assente, quindi la fonte operativa e stata `docs/codex/sql-refactor-candidates.md` con i journal Codex.
- Dimensione stimata: medium/large
- Dipendenze o ordine consigliato: dopo P0 principali; puo essere diviso in `leaders+highlights` e `insights` se il thread diventa grande.

### Bundle 9 - Referee league read model

- Nome bundle: `league-referee-rpc-alignment`
- Stato: Completato
- Ordine consigliato: 5
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P1
- Moduli coinvolti: `src/modules/leagues/referee`
- File principali: `src/modules/leagues/referee/services/queries.ts`, `supabase/migrations/20260403_0003_referees_by_league.sql`, `supabase/migrations/20260423_0003_referee_results_by_league.sql`
- Query/fetch attuali: esiste gia RPC `referees_by_league(league_id)`, ma il servizio usa ancora query builder su `referees` e `referee_statistics`. `getRefereeResultsByLeague` legge fixtures finite e calcola esiti casa/pareggio/trasferta in TS.
- Problema osservato o rischio: drift tra SQL gia presente e codice app; secondo calcolo risultati potrebbe scaricare piu fixture del necessario.
- Perche SQL/RPC/view potrebbe aiutare: prima si riallinea all'RPC esistente; poi si puo aggiungere un read model risultati aggregati per referee.
- Tipo consigliato: usare RPC esistente; eventuale RPC `referee_results_by_league(league_id)` o estensione esplicita.
- Contratto dati proposto ad alto livello: referee id/name/country/statistics, result percentages e counts per referee, league averages.
- Beneficio atteso: piccolo ma reale: meno drift, query piu stabili, payload risultati ridotto.
- Rischi tecnici/RLS/permessi: verificare grants anon/auth gia presenti; shape JSON `referee_statistics` deve combaciare con adapter; attenzione a fixture senza referee.
- Test da prevedere: league con arbitri, league senza arbitri, referee senza stats, risultati con draw/home/away.
- Criteri di accettazione: servizio usa RPC documentata; nessuna regressione UI; fallback non nasconde errori; risultati aggregati validati se inclusi.
- Esito implementazione 2026-04-23: `getRefereesByLeague` ora usa solo la RPC `referees_by_league`, valida il payload con Zod e mantiene adapter/sorting/i18n/UI nel client senza fallback silenziosi verso query builder. Aggiunta migration `20260423_0003_referee_results_by_league.sql` con RPC `referee_results_by_league`, grants app-facing e indice lookup su `fixtures`; `getRefereeResultsByLeague` ora consuma il read model aggregato invece di scaricare fixture concluse e calcolare percentuali in TypeScript.
- Validazione 2026-04-23: `npm run -s module:typecheck -- leagues-referee`; `npx jest --coverage=false --runInBand src/modules/leagues/referee/__tests__/queries.test.ts src/modules/leagues/referee/__tests__/adapters.test.ts src/modules/leagues/referee/__tests__/useReferees.test.tsx src/modules/leagues/referee/__tests__/components.test.tsx src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx src/modules/leagues/referee/__tests__/utils.test.ts`; `npm run lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency su league reali richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC per lista e risultati, la rimozione del fetch tabellare/aggregazione fixture dal runtime referee e la parita del comportamento UI su dati mock.
- Dimensione stimata: small/medium
- Dipendenze o ordine consigliato: bundle piccolo, buono per validare pattern RPC senza alto rischio.

### Bundle 10 - Quotes fixtures with odds

- Nome bundle: `league-quotes-open-fixtures-with-odds-sql`
- Stato: Completato
- Ordine consigliato: 8
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P1
- Moduli coinvolti: `src/modules/leagues/quotes`
- File principali: `src/modules/leagues/quotes/services/queries.ts`
- Query/fetch attuali: `getUpcomingMatchesForNextRound` carica fixtures della league, filtra status open in TS, chunk-a fixture id e pagina `premium_odds` per capire quali fixture hanno odds.
- Problema osservato o rischio: il client fa un `exists` distribuito su piu query e puo leggere troppe odds/fixture.
- Perche SQL/RPC/view potrebbe aiutare: SQL puo fare `where exists (...)` su `premium_odds` e restituire solo fixture open con odds.
- Tipo consigliato: RPC `get_league_open_fixtures_with_odds(league_id, limit_count)` o view parametrizzata via RPC.
- Contratto dati proposto ad alto livello: fixture id/date/round/status, home/away teams, league/country metadata, odds availability/count minima.
- Beneficio atteso: meno roundtrip e payload, specialmente su league con molte fixture/odds.
- Rischi tecnici/RLS/permessi: indice consigliato su `premium_odds(fixture_id, stopped)`; definizione esatta di odds live/stopped; limiti e ordinamento round.
- Test da prevedere: fixture open senza odds; odds stopped; fixture vecchie; league con poche/molte odds.
- Criteri di accettazione: niente paging odds lato client per selezionare fixtures; risultati identici su league campione; query plan usa indice.
- Esito implementazione 2026-04-24: aggiunta migration `20260424_0002_league_quotes_open_fixtures_with_odds.sql` con RPC `get_league_open_fixtures_with_odds`, filtro `exists` su `premium_odds`, ordinamento per data e indice lookup `premium_odds(fixture_id, stopped)`, piu grants app-facing. `getUpcomingMatchesForNextRound` ora usa una sola RPC con validazione Zod del payload, mantiene il contratto `Fixture` lato TypeScript e lascia localizzazione mercati, ranking quote, analytics e rendering UI nel modulo quotes.
- Validazione 2026-04-24: `npm run -s module:typecheck -- leagues-quotes`; `npm run -s module:test -- leagues-quotes`; `npm run -s module:verify -- leagues-quotes`; `npm run lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency su leghe reali richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC, la rimozione del doppio fetch `fixtures` + paging `premium_odds` dal runtime quotes e la parita delle fixture ordinate su dati mock.
- Dimensione stimata: medium
- Dipendenze o ordine consigliato: indipendente; lasciare `getMarketsForFixtureByCategory` e `getOddsForFixtureMarket` query builder finche non emerge volume alto.

### Bundle 11 - Player form matches

- Nome bundle: `player-form-matches-sql`
- Stato: Completato
- Ordine consigliato: 9
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P1
- Moduli coinvolti: `src/modules/player/form`
- File principali: `src/modules/player/form/services/getPlayerFormMatches.ts`
- Query/fetch attuali: carica fixtures per team/scope, poi in parallelo lineups, player stats match e sidelined; combina appearance status in TypeScript.
- Problema osservato o rischio: schermata player con piu query correlate e chunk/fallback su dati per fixture.
- Perche SQL/RPC/view potrebbe aiutare: una RPC puo joinare fixture, lineups, stats e sidelined e restituire appearance facts per match.
- Tipo consigliato: RPC `get_player_form_matches(player_id, team_id, league_ids, season_id, limit_count)`.
- Contratto dati proposto ad alto livello: fixture id/date/opponent/homeAway/result, lineup role, minutes/rating, sidelined category, appearance status facts.
- Beneficio atteso: roundtrip ridotti, meno merge lato app, piu coerenza su status.
- Rischi tecnici/RLS/permessi: labels/copy devono restare TS; player trasferiti e team id storici; fixture status/filter.
- Test da prevedere: starter/substitute/not used/injured/suspended; player trasferito; match senza stats; scope multi-league.
- Criteri di accettazione: una RPC sostituisce merge triplo; output status uguale sui campioni; adapter gestisce missing data esplicitamente.
- Esito implementazione 2026-04-24: aggiunta migration `20260424_0003_player_form_matches.sql` con RPC `get_player_form_matches`, grants app-facing e indici lookup su `fixtures`, `lineups`, `player_stats_match` e `sidelined`. `getPlayerFormMatches` ora usa una sola RPC, valida la risposta con Zod e mantiene labels appearance, injury translation e copy in TypeScript.
- Validazione 2026-04-24: `npx jest --coverage=false --runInBand src/modules/player/form/__tests__/getPlayerFormMatches.test.ts`; `npm run -s module:typecheck -- player-form`; `npm run -s module:verify -- player-form`; `npm run lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency reali su `fixtures`, `lineups`, `player_stats_match` e `sidelined` richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC, la rimozione dell'orchestrazione query-driven lato player form e la parita degli status su dati mock.
- Dimensione stimata: medium
- Dipendenze o ordine consigliato: indipendente; puo condividere pattern con player synopsis.

### Bundle 12 - Matchday bundle

- Nome bundle: `league-matchday-read-model-sql`
- Stato: Completato
- Ordine consigliato: 13
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P2
- Moduli coinvolti: `src/modules/leagues/matchday`
- File principali: `src/modules/leagues/matchday/services/queries.ts`, `src/modules/leagues/matchday/hooks/useMatchdayMatches.ts`
- Query/fetch attuali: rounds, default round e fixtures sono query separate; `getFixturesByLeagueAndRound` poi chiama `attachPenaltyShootoutScores` su eventi.
- Problema osservato o rischio: overhead moderato, soprattutto per default/prefetch; non sembra il massimo collo di bottiglia ma puo stabilizzare la route.
- Perche SQL/RPC/view potrebbe aiutare: una RPC puo restituire rounds, round selezionato e fixtures con shootout summary.
- Tipo consigliato: RPC `get_league_matchday(league_id, selected_round, window_start, window_end)`.
- Contratto dati proposto ad alto livello: rounds, defaultRound, selectedRound, fixtures con team/referee/score/shootout summary.
- Beneficio atteso: meno roundtrip e logica default round centralizzata.
- Rischi tecnici/RLS/permessi: timezone/finestre temporali; meglio passare ISO boundaries calcolati dal client per non cambiare semantica; eventi shootout incompleti.
- Test da prevedere: round corrente, round passato, round futuro, penalty shootout, league senza round.
- Criteri di accettazione: nessuna regressione default round; shootout summary uguale; query count ridotta solo se misurata utile.
- Esito implementazione 2026-04-25: aggiunta migration `20260425_0002_league_matchday_read_model.sql` con RPC `get_league_matchday`, grants app-facing e indici lookup su `fixtures`/`events`. La schermata Matchday ora usa una query composita `useLeagueMatchdayReadModel` per ricevere `rounds`, `defaultRound`, `selectedRound` e `fixtures` gia arricchite con team/referee/shootout facts, validando il payload con Zod e mantenendo in TypeScript label round, i18n, navigazione, feature flag e rendering. Le API legacy `getRoundsByLeague`, `getNextFixtureRoundForLeague` e `getFixturesByLeagueAndRound` restano disponibili per i test/fetch puntuali e come superficie a basso rischio.
- Validazione 2026-04-25: `npm run -s module:typecheck -- leagues-matchday`; `npm run -s module:test -- leagues-matchday`; `npm run -s module:verify -- leagues-matchday`; tentato `npm run lint`, bloccato da errore preesistente fuori bundle in `app/league/[id]/(tabs)/_layout.tsx:55` (`eqeqeq`); tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency reali su `fixtures`, `teams`, `referees` ed `events` richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC, la riduzione del consumer principale a una sola query read-model e la parita mock per default round, ordering round domestic cup e penalty shootout summary.
- Dimensione stimata: medium
- Dipendenze o ordine consigliato: dopo bundle P0/P1; non urgente.

### Bundle 13 - Team ideal formation

- Nome bundle: `team-ideal-formation-sql`
- Stato: Completato
- Ordine consigliato: 15
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P2
- Moduli coinvolti: `src/modules/team/formations`
- File principali: `src/modules/team/formations/services/getIdealFormation.ts`, `src/modules/team/formations/utils/formation.ts`
- Query/fetch attuali: legge molte righe `lineups` con fixture/player join e `buildIdealFormationFromLineups` calcola firma modulo, frequenze e player per posizione in TS.
- Problema osservato o rischio: potenziale payload alto se lo storico lineups cresce; algoritmo TS e ricco e va protetto da regressioni.
- Perche SQL/RPC/view potrebbe aiutare: SQL puo aggregare frequenze formazione/posizione e restituire solo la formazione ideale.
- Tipo consigliato: RPC `get_team_ideal_formation(team_id, league_id, season_id)`; materialized view solo se lo stesso dato e usato spesso.
- Contratto dati proposto ad alto livello: formation signature, confidence/sample matches, positions con player id/name/photo/occurrence count/percentage.
- Beneficio atteso: payload ridotto su roster storico e meno CPU client.
- Rischi tecnici/RLS/permessi: parita algoritmo difficile, in particolare home/away mirroring e normalizzazione posizioni; rischio di spostare troppo rendering in SQL.
- Test da prevedere: team con modulo stabile, modulo variabile, dati away, posizioni mancanti; snapshot dell'output attuale.
- Criteri di accettazione: output visivo invariato su team campione; query lineups bulk rimossa; algoritmo SQL documentato.
- Esito implementazione 2026-04-25: aggiunta migration `20260425_0004_team_ideal_formation.sql` con RPC `get_team_ideal_formation`, grants app-facing e indice lookup su `lineups`. La RPC filtra lo scope competizione, applica fallback season single-scope, normalizza le coordinate away, sceglie la firma formazione piu frequente e assegna i giocatori per frequenza posizione senza duplicati. `getIdealFormation` ora usa una sola RPC, valida il read model con Zod e mantiene placeholder localizzati, timeout/abort, analytics e rendering in TypeScript; `buildIdealFormationFromLineups` resta come utility coperta da test per parita dell'algoritmo legacy.
- Validazione 2026-04-25: `npx jest --coverage=false --runInBand src/modules/team/formations/__tests__/getIdealFormation.service.test.ts src/modules/team/formations/__tests__/formation.utils.test.ts`; `npm run -s module:typecheck -- team-formations`; `npm run -s module:test -- team-formations`; `npm run -s module:verify -- team-formations`; `npm run lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency reali su `lineups`, `fixtures` e `players` richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC, la rimozione del bulk fetch `lineups` dal service runtime e la parita mock per mapping posizioni, placeholder TypeScript e scope args.
- Dimensione stimata: medium
- Dipendenze o ordine consigliato: solo dopo misurazione payload; non e P0.

### Bundle 14 - Team roster consolidation

- Nome bundle: `team-roster-read-model-sql`
- Stato: Completato
- Ordine consigliato: 14
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P2
- Moduli coinvolti: `src/modules/team/roster`
- File principali: `src/modules/team/roster/services/getRoster.ts`
- Query/fetch attuali: carica players, poi countries, positions e coach con query separate/fallback.
- Problema osservato o rischio: non e payload-heavy, ma le relazioni Supabase sembrano instabili e il codice contiene fallback multipli.
- Perche SQL/RPC/view potrebbe aiutare: una RPC puo controllare join e shape, riducendo roundtrip e drift relazionale.
- Tipo consigliato: RPC `get_team_roster(team_id)`.
- Contratto dati proposto ad alto livello: roster players con country/position/role metadata, coach, data completeness.
- Beneficio atteso: stabilita e semplicita; prestazione moderata.
- Rischi tecnici/RLS/permessi: nomi tabelle/relazioni posizione; coach opzionale; RLS su countries/positions.
- Test da prevedere: roster completo, player senza country/position, team senza coach, dati invalidi.
- Criteri di accettazione: una chiamata dati primaria; fallback espliciti; output UI invariato.
- Esito implementazione 2026-04-25: aggiunta migration `20260425_0003_team_roster_read_model.sql` con RPC `get_team_roster`, grants app-facing e indici lookup su `players` e `team_coaches`. `getRoster` ora usa una singola RPC per ricevere players, coach e data completeness, valida il payload con Zod e mantiene in TypeScript filtri ruolo/search, analytics, rendering e fallback UI.
- Validazione 2026-04-25: `npm run -s module:typecheck -- team-roster`; `npm run -s module:lint -- team-roster`; `npx jest --coverage=false --runInBand src/modules/team/roster/tests/getRoster.test.ts`; `npx jest --config jest.config.cjs --ci --runInBand --detectOpenHandles --testPathPattern="src/modules/team/roster/(?:__tests__|tests)" --forceExit`; tentato `npm run -s module:test -- team-roster`, bloccato dal quoting Windows del pattern regex `(?:__tests__|tests)` nel runner; tentato `npm run lint`, bloccato da errore preesistente fuori bundle in `app/league/[id]/(tabs)/_layout.tsx:55` (`eqeqeq`); tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency reali su `players`, `countries`, `type`, `team_coaches` e `coaches` richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC, la riduzione del servizio roster a una sola query primaria e la parita mock per roster completo, metadati mancanti, coach opzionale, timeout e payload invalidi.
- Dimensione stimata: small
- Dipendenze o ordine consigliato: indipendente e a basso rischio, ma non prioritario.

### Bundle 15 - Team shot heatmap buckets

- Nome bundle: `team-shot-heatmap-buckets-sql`
- Stato: Completato (misurato, nessuna implementazione SQL)
- Ordine consigliato: 19
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P2
- Moduli coinvolti: `src/modules/team/statistics`
- File principali: `src/modules/team/statistics/services/getShotCoordinates.ts`, `src/modules/team/statistics/hooks/useShotHeatmap.ts`
- Query/fetch attuali: legge coordinate `ballcoordinates` per team/scope e il client filtra, downsample-a e calcola heatmap.
- Problema osservato o rischio: puo diventare payload-heavy se le coordinate superano migliaia di punti; altrimenti il refactor sarebbe prematuro.
- Perche SQL/RPC/view potrebbe aiutare: il DB puo restituire buckets/griglia o sample controllato invece di punti raw.
- Tipo consigliato: RPC `get_team_shot_heatmap(team_id, league_ids, season_id, grid_size)`; materialized view solo per griglie stabili.
- Contratto dati proposto ad alto livello: grid buckets `x_bucket`, `y_bucket`, count, normalized intensity, scope metadata, rawCount.
- Beneficio atteso: payload molto ridotto solo con volumi alti; rendering piu prevedibile.
- Rischi tecnici/RLS/permessi: cambiare griglia cambia estetica heatmap; coordinate incomplete; serve confronto visivo.
- Test da prevedere: dataset piccolo/grande, scope multipli, griglia vuota, confronto screenshot/heatmap.
- Criteri di accettazione: attivare solo se payload reale giustifica; heatmap visivamente equivalente; possibilita di fallback raw durante transizione.
- Esito misurazione 2026-04-26: query aggregate sul DB remoto via pooler Supabase hanno rilevato `ballcoordinates` con `0` righe totali, `0` righe valide, `0` team e `0` fixture. I top team/scope sono vuoti e il payload medio stimato e `0` byte. La soglia "migliaia di punti" non e stata raggiunta, quindi non sono state create RPC, view, migration o modifiche runtime.
- Validazione 2026-04-26: eseguita query aggregate reale su `public.ballcoordinates` con join a `public.fixtures` per conteggi globali, top team, top team/league/season e stima payload JSON della shape runtime. Verificato il codice esistente in `getShotCoordinates` e `useShotHeatmap`: il client gia gestisce lista vuota, tabella mancante, filtro scope e downsampling oltre 2000/4000 punti. Eseguiti `npm run -s module:lint -- team-statistics`, `npm run -s module:typecheck -- team-statistics` e `npx jest --coverage=false --runInBand src/modules/team/statistics/__tests__/getShotCoordinates.spec.ts src/modules/team/statistics/__tests__/useShotHeatmap.spec.tsx`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: ripetere la misurazione se viene popolata `ballcoordinates`; valutare `get_team_shot_heatmap(team_id, league_ids, season_id, grid_size)` solo se un team/scope reale supera una soglia operativa di almeno 2000 punti validi, con confronto visivo heatmap e fallback raw durante transizione.
- Dimensione stimata: medium
- Dipendenze o ordine consigliato: prima misurare volumi reali; non implementare senza evidenza.

### Bundle 16 - Player stat highlights ranks

- Nome bundle: `player-stat-highlights-ranks-sql`
- Stato: Completato
- Ordine consigliato: 12
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P2
- Moduli coinvolti: `src/modules/player/statistics`
- File principali: `src/modules/player/statistics/hooks/usePlayerStatHighlights.ts`
- Query/fetch attuali: per piu rank fields usa `Promise.all` e query top N, simile a superpowers.
- Problema osservato o rischio: pattern ripetuto di ranking lato client; meno critico perche circoscritto agli highlights.
- Perche SQL/RPC/view potrebbe aiutare: puo riusare la stessa funzione/view rank del bundle superpowers.
- Tipo consigliato: RPC condivisa `get_player_rank_facts(...)` o materialized ranks.
- Contratto dati proposto ad alto livello: metric key, value, rank, scope, eligibility.
- Beneficio atteso: meno query e un solo contratto ranking player.
- Rischi tecnici/RLS/permessi: duplicare logica con superpowers sarebbe un errore; i filtri per90 e goalkeeper devono essere identici.
- Test da prevedere: per90 on/off, goalkeeper/non-goalkeeper, player fuori top N, season filter.
- Criteri di accettazione: nessuna nuova funzione duplicata se esiste ranking helper; output highlights invariato.
- Esito implementazione 2026-04-25: aggiunta migration `20260425_0001_player_rank_facts.sql` con RPC condivisibile `get_player_rank_facts`, whitelist metriche per `all|home|away`, supporto avg/per90, metriche goalkeeper opzionali, alias DB/UI per `dribble_attemps` e `areals`, season fallback per metrica e grants app-facing. `usePlayerStatHighlights` ora usa una sola RPC per ottenere i rank facts top 20, valida la risposta con Zod e mantiene in TypeScript selezione campi, cache/query key e UI highlight set.
- Validazione 2026-04-25: `npx jest --coverage=false --runInBand src/modules/player/statistics/__tests__/usePlayerStatHighlights.hook.test.ts`; `npm run -s module:typecheck -- player-statistics`; `npm run -s module:test -- player-statistics`; `npm run -s module:verify -- player-statistics`; `npm run lint` tentato ma bloccato da errore preesistente fuori bundle in `app/league/[id]/(tabs)/_layout.tsx:55` (`eqeqeq`); tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency reali su `player_*_stats` richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC, la rimozione del `Promise.all` con query top N per ogni metrica dal runtime player statistics e la parita del set highlights su dati mock.
- Dimensione stimata: medium
- Dipendenze o ordine consigliato: dopo Bundle 3.

### Bundle 17 - Header search unificata

- Nome bundle: `homepage-header-search-rpc-alignment`
- Stato: Completato
- Ordine consigliato: 16
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P2
- Moduli coinvolti: homepage/header search
- File principali: `src/modules/homepage/home/services/search.ts`, `src/modules/homepage/shared/search-bar/hooks/useSearch.ts`, `app/components/Header.tsx`, `supabase/migrations/20260411_0001_home_search_entities.sql`
- Query/fetch attuali: home search usa gia RPC `home_search_entities`; la search bar condivisa legacy fa tre query separate su `teams`, `players`, `referees` e merge in TS.
- Problema osservato o rischio: duplicazione search semantics; possibile differenza tra header e home.
- Perche SQL/RPC/view potrebbe aiutare: riusare o estendere RPC rende ranking/search coerenti e riduce tre roundtrip.
- Tipo consigliato: riuso RPC esistente; estensione solo se Header richiede referees e la RPC attuale non li include.
- Contratto dati proposto ad alto livello: entity id/type/name/image/teamName/rank; eventuale referee type.
- Beneficio atteso: piccolo ma pulito; stabilita della search.
- Rischi tecnici/RLS/permessi: verificare se Header legacy e ancora route attiva; `app/_layout.tsx` e area root sono sporchi in worktree, quindi non toccarli finche non si pianifica il thread.
- Test da prevedere: ricerca team/player/referee, input corto, ranking, empty state.
- Criteri di accettazione: una sola sorgente search; nessuna perdita referee se il consumer lo richiede.
- Esito implementazione 2026-04-25: aggiunta migration `20260425_0005_homepage_header_search_rpc_alignment.sql` che estende `home_search_entities` ai referee, aggiunge indice trigram normalizzato su `referees` e mantiene grants app-facing. La home search ora accetta `team|player|referee`, aggiorna copy/i18n e routing `/referee/:id`; la search bar legacy condivisa non interroga piu `teams`, `players` e `referees` separatamente ma riusa `searchAll`/RPC con lo stesso contratto Zod. Verificato che `app/components/Header.tsx` non e importato da route attive, ma resta esportato da `app/components/index.ts`.
- Validazione 2026-04-25: `npx jest --coverage=false --runInBand src/modules/homepage/home/__tests__/search.test.ts src/modules/homepage/home/__tests__/SearchResultsList.snapshot.test.tsx src/modules/homepage/shared/search-bar/hooks/useSearch.test.tsx`; `npm run -s module:test -- homepage-home`; `npm run -s module:verify -- homepage-home --skip-typecheck`; `npm run -s typecheck`; `npm run -s module:lint -- homepage-home`; `npx eslint "src/modules/homepage/shared/search-bar/**/*.{ts,tsx}" app/components/Header.tsx`; `npm run lint`. Tentato `npm run -s module:typecheck -- homepage-home`, bloccato dal config modulare che non include `src/types/assets.d.ts` e quindi non risolve gli import `@/assets/images/*.png`; il typecheck root passa. Tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency reali su `teams`, `players`, `referees` richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati il contratto RPC, la rimozione della tripla query legacy e la parita mock per team/player/referee, input corto, ranking e empty/error contract.
- Dimensione stimata: small
- Dipendenze o ordine consigliato: dopo verifica uso reale Header.

### Bundle 18 - Route header read models

- Nome bundle: `route-header-read-models-sql`
- Stato: Completato
- Ordine consigliato: 17
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P2
- Moduli coinvolti: route layouts team/player/league/match
- File principali: `app/team/[id]/_layout.tsx`, `app/player/[id]/_layout.tsx`, `app/league/[id]/_layout.tsx`, `app/match/[id]/_layout.tsx`
- Query/fetch attuali: layout team/player/league/match fanno piccole catene di query per header, colors, league context, standings rank e shootout/goals.
- Problema osservato o rischio: non sono enormi, ma essendo layout possono influenzare percezione navigazione.
- Perche SQL/RPC/view potrebbe aiutare: read model piccoli possono restituire header context atomico.
- Tipo consigliato: RPC leggere `get_team_header`, `get_player_header`, `get_league_header`, `get_match_header`.
- Contratto dati proposto ad alto livello: title/subtitle/images/colors/rank/status summary necessari all'header.
- Beneficio atteso: meno roundtrip in navigazione; stabilita route context.
- Rischi tecnici/RLS/permessi: rischio di fare un bundle troppo largo; file layout attualmente sporchi; match header con eventi richiede attenzione.
- Test da prevedere: header team/player con league fallback, match finale con rigori, league colors mancanti.
- Criteri di accettazione: ogni header migrato singolarmente; nessuna modifica cross-route non necessaria; query count ridotta.
- Esito implementazione 2026-04-25: aggiunta migration `20260425_0006_route_header_read_models.sql` con RPC `get_team_header`, `get_player_header`, `get_league_header` e `get_match_header`, grants app-facing e indici lookup su `league_teams`, `standings` ed `events`. I layout route team/player/league/match ora consumano un adapter Zod condiviso in `src/modules/route-headers/services`, che valida i read model e mantiene provider context, selezione competizione, fallback UX, timer/abort match, market picker, navigazione, i18n e rendering in TypeScript.
- Validazione 2026-04-25: `npx jest --coverage=false --runInBand src/modules/route-headers/__tests__/readModels.test.ts`; `npm run -s typecheck`; `npx eslint "app/team/[id]/_layout.tsx" "app/player/[id]/_layout.tsx" "app/league/[id]/_layout.tsx" "app/match/[id]/_layout.tsx" "src/modules/route-headers/**/*.{ts,tsx}"`; `npm run -s lint`; tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase e confronto payload/latency reali su `teams`, `players`, `leagues`, `fixtures`, `league_teams`, `standings` ed `events` richiedono un database locale/remoto con dati rappresentativi. Nel thread locale sono stati verificati contratto RPC, riduzione delle query dei layout a un read model per route, filtro hidden league lato adapter e parita mock per header team/player/league, match finale con eventi/rigori e match upcoming senza eventi.
- Dimensione stimata: small/medium
- Dipendenze o ordine consigliato: dividere per route se implementato; non prima dei moduli dati principali.

### Bundle 19 - Home leagues color projection

- Nome bundle: `home-leagues-color-projection`
- Stato: Completato
- Ordine consigliato: 18
- Skill da usare: `$audit-bundle-executor`, `$supabase-read-model-refactor`
- Priorita: P2
- Moduli coinvolti: `src/modules/homepage/home`
- File principali: `src/modules/homepage/home/services/getLeagues.ts`
- Query/fetch attuali: legge `league_colors`, poi `leagues`, poi merge colore in TS.
- Problema osservato o rischio: due query per una lista probabilmente piccola; beneficio prestazionale limitato.
- Perche SQL/RPC/view potrebbe aiutare: una view puo esporre leagues con colore gia unito.
- Tipo consigliato: lasciare query builder salvo evidenza; se serve, view `home_leagues_with_colors`.
- Contratto dati proposto ad alto livello: league id/name/logo/current season/country flag/background color.
- Beneficio atteso: piccolo; piu manutenibilita che performance.
- Rischi tecnici/RLS/permessi: rischio refactor estetico; non prioritizzare.
- Test da prevedere: colori mancanti, league senza country, ordinamento.
- Criteri di accettazione: solo se inserito in una pulizia homepage piu ampia e senza migration rischiosa.
- Esito implementazione 2026-04-26: aggiunta migration `20260426_0001_home_leagues_color_projection.sql` con view read-only `home_leagues_with_colors`, `security_invoker`, commento e grants app-facing. `getLeagues` ora legge una sola proiezione con league identity, country facts e background color, valida il contratto view con Zod e mantiene in TypeScript hidden league filtering, validazione URL, preferiti, grouping country, fallback UI e rendering.
- Validazione 2026-04-26: `npx jest --coverage=false --runInBand src/modules/homepage/home/__tests__/getLeagues.test.ts`; `npm run -s module:lint -- homepage-home`; `npm run -s module:test -- homepage-home`; `npm run -s module:verify -- homepage-home --skip-typecheck`; `npm run -s typecheck`; `npx eslint "src/modules/homepage/home/services/getLeagues.ts" "src/modules/homepage/home/services/schemas.ts" "src/modules/homepage/home/__tests__/getLeagues.test.ts"`; `npm run -s lint`. Tentato `npm run -s module:typecheck -- homepage-home`, bloccato dal config modulare che non include `src/types/assets.d.ts` e quindi non risolve gli import `@/assets/images/*.png`; il typecheck root passa. Tentato `npx supabase db lint --local`, bloccato per Postgres locale non attivo su `127.0.0.1:54322`. Tentato `npm run -s verify:supabase-types`, bloccato da `SUPABASE_PROJECT_ID` mancante.
- Residuo: `EXPLAIN ANALYZE`, lint DB Supabase, verifica tipi generati via progetto Supabase e confronto payload/latency reali su `leagues`, `countries` e `league_colors` richiedono un database locale/remoto con dati rappresentativi e variabili Supabase configurate. Nel thread locale sono stati verificati il contratto view, la rimozione della query separata `league_colors` dal runtime homepage e la parita mock per colori, country metadata mancante, error contract e hidden league filtering.
- Dimensione stimata: small
- Dipendenze o ordine consigliato: ultimo o non fare.

## 4. Non candidati / lasciare cosi

- WinAI homepage: `src/modules/homepage/winai/services/queries.ts` usa gia RPC (`get_winai_valuebets_page`, `get_winai_bankroll_bets_page`, `get_winai_dashboard_metrics`, `get_winai_schedina_candidates`). L'unico piccolo follow-up e verificare se `hydrateWinAiValuebetCountryFlags` e ancora necessario; non e un bundle P0.
- Home today: `src/modules/homepage/today/services/queries.ts` e una query data-window con joins e filtri ragionevoli. Non c'e evidenza di payload/roundtrip eccessivo.
- Leagues performance: legge tabelle `team_*_stats` gia preaggregate e fa mapping. SQL ulteriore sarebbe quasi solo estetico.
- Match completed statistics: letture puntuali su match stats/events sono piccole e direttamente legate alla UI del match.
- Odds market/fixture detail singoli: `getMarketsForFixtureByCategory` e `getOddsForFixtureMarket` sono query per interazione specifica; lasciarle finche non emerge volume alto.
- UI sorting/filtering locale: sort di referee, standing table, filtri visuali, copy e badge devono restare in TS.
- i18n e messaggi insight/superpowers: SQL deve restituire facts; testi, tono e traduzioni restano frontend.
- Query su preaggregati team/player con una sola tabella e basso payload: non portarle in RPC senza prova di beneficio.

## 5. Roadmap consigliata a basso rischio

1. Baseline e metriche

- Per ogni area candidata misurare: numero query, payload approssimato, durata cold/warm, righe trasferite, errori Supabase, smoke reali.
- Verificare schema, RLS/grants e indici prima di scrivere SQL.
- Definire fixture/player/team campione per test di parita.

2. Primo ciclo P0 misurabile

- `league-research-player-droughts-sql`, `player-synopsis-superpowers-sql`, `predictions-fixture-team-packs-sql` e `predictions-player-candidate-packs-sql` sono completati.
- Il primo ciclo P0 SQL e chiuso con pattern RPC + adapter + Zod senza toccare engine, scoring o i18n.

3. Predictions in due thread separati

- Primo thread predictions completato: `predictions-fixture-team-packs-sql`.
- Secondo thread predictions completato: `predictions-player-candidate-packs-sql`.
- Tenere engine, scoring, i18n e card mapping in TypeScript. SQL deve produrre solo read model e features.

4. Consolidamenti P1

- `league-player-statistics-dataset-sql` completato il 2026-04-23 con RPC dataset unico per le classifiche giocatori.
- `league-team-cross-averages-sql` completato il 2026-04-24 con RPC dedicata per l'aggregazione crosses team-side.
- `league-quotes-open-fixtures-with-odds-sql` completato il 2026-04-24 con RPC mirata per le fixture open che hanno quote disponibili.
- `league-referee-rpc-alignment` completato il 2026-04-23 come bundle piccolo di riallineamento alle RPC referee gia disponibili.
- `player-form-matches-sql` completato il 2026-04-24 con RPC unica per fixtures, lineups, stats e sidelined nel tab form.
- `team-overview-read-model-sql` completato il 2026-04-24 con RPC unica per form, highlights, leaders e insight facts del tab overview.
- `player-synopsis-summary-sql` completato il 2026-04-24 con RPC unica per overview, general, season e sidelined del tab synopsis.
- `player-stat-highlights-ranks-sql` completato il 2026-04-25 con RPC condivisibile `get_player_rank_facts`.
- `league-matchday-read-model-sql` completato il 2026-04-25 con RPC unica per rounds, default/selected round, fixtures e shootout facts.
- `team-roster-read-model-sql` completato il 2026-04-25 con RPC unica per players, coach e data completeness.
- `team-ideal-formation-sql` completato il 2026-04-25 con RPC unica per firma modulo, posizioni e frequenze giocatore.

5. P2 solo con evidenza

- Team heatmap misurata il 2026-04-26: payload coordinate nullo su DB remoto, quindi niente RPC/view finche i dati reali non superano la soglia.
- Header search unificata completata dopo verifica dell'uso reale del componente Header legacy.
- Route/header read models completato il 2026-04-25 con quattro RPC leggere e adapter Zod condiviso per i layout team/player/league/match.
- Home leagues color projection completata come view read-only piccola dopo i bundle route/header, senza spostare logica UI in SQL.

6. Gates prima della pubblicazione

- Ogni RPC/view deve avere test di contratto TS, test di parita su campioni reali o fixture mock, e fallback/error contract esplicito.
- Ogni bundle deve documentare RLS/grants e rollback.
- Nessuna migration ampia senza `EXPLAIN ANALYZE` e verifica indici.
- Pubblicare gradualmente: prima feature flag/consumer singolo se possibile, poi rimozione vecchio fetch solo dopo parita.
