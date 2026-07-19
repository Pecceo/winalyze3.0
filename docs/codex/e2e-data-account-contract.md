# E2E Data And Account Contract

Ultimo aggiornamento: 2026-05-03

Fonte: `docs/codex/e2e-release-roadmap.md`, `E2E-BUNDLE-04 E2E Data And Account Contract`.

## Status

Stato operativo: completato.

Il primo progetto Supabase E2E e' stato scartato dopo aver raggiunto lo stato read-only per limite spazio. Il nuovo progetto Supabase E2E e' `sxoipzvinbzdwaopjvha`; il repo genera un mini-seed locale con `scripts/e2e-create-small-seed.cjs` usando i dump gia' disponibili in `.tmp/e2e-db-copy`.

Il mini-seed e' stato caricato, i data checks anonimi sono verdi e il contract check autenticato passa con l'account E2E. I bundle successivi possono usare questi valori come contratto stabile per i flow P0.

Nota 2026-05-01: l'account runner-only espone ora un `birth_date` sintetico adulto nel profilo applicativo. `E2E-BUNDLE-08` ha validato che l'app monta Quotes senza bypass di compliance; i flow che attraversano superfici gated per eta' devono continuare a usare un account E2E adulto e non dati personali reali.

## Validated E2E Candidate

Valori non segreti dell'ambiente candidato:

- project ref: `sxoipzvinbzdwaopjvha`
- project URL: `https://sxoipzvinbzdwaopjvha.supabase.co`
- publishable key: `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<set-outside-git>`
- source dataset: progetto Supabase `2025/2026`
- `E2E_LEAGUE_ID`: `8`
- `E2E_LEAGUE_COUNTRY_ID`: `462`
- `E2E_LEAGUE_SEARCH_TEXT`: `Everton`
- `E2E_TEAM_ID`: `13`
- `E2E_OPPONENT_TEAM_ID`: `9`
- `E2E_PLAYER_ID`: `1826`
- `E2E_UPCOMING_FIXTURE_ID`: `19427211`
- `E2E_UPCOMING_ROUND`: `35`
- `E2E_COMPLETED_FIXTURE_ID`: `19427202`
- `E2E_COMPLETED_ROUND`: `34`
- `E2E_REFEREE_ID`: `15273`
- `E2E_QUOTES_CONTRACT`: `non_empty`
- `E2E_PREDICTIONS_CONTRACT`: `non_empty`
- `E2E_QUOTES_FIXTURE_ID`: `19427212`
- `E2E_QUOTES_MARKET_ID`: `6`
- `E2E_QUOTES_ODD_ID`: `231264247110`

Nota dati: il mini-seed non copia l'intero database. Include Premier League 2025/2026, fixture, team, player, quote e statistiche minime necessarie al contratto P0. `prediction_settlements` e altri dataset runtime larghi non sono richiesti dal contratto P0 `non_empty`, che usa i read model `get_prediction_fixture_team_packs` e `get_prediction_fixture_player_packs`.

## Environment Decision

Il gate E2E P0 deve usare un progetto Supabase dedicato a staging/E2E, oppure uno staging esistente formalmente approvato per test black-box ripetibili.

Produzione e prod shadow non sono accettati per il gate P0 iniziale, perche' la roadmap vieta dipendenze da produzione live, fixture mutabili e dati non controllati. Una futura eccezione richiede un bundle esplicito con risk assessment, ownership e rollback.

Runtime pubblico per la build `e2e-test`:

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- eventuali feature flag pubblici necessari alla release surface, tramite `EXPO_PUBLIC_FEATURE_FLAGS_DEFAULT_JSON`

`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e' l'unico contratto supportato per frontend/E2E.

Runner-only, fuori bundle app e fuori git:

- `E2E_TEST_EMAIL`
- `E2E_TEST_PASSWORD`
- fixture ids elencati nella matrice sotto

Nota gate Maestro/EAS: i contratti restano nominati `E2E_*`, ma il workflow EAS
espone ai flow alias `MAESTRO_E2E_*` perche' Maestro legge automaticamente dal
runner solo le variabili shell con prefisso `MAESTRO_`. I valori restano gli
stessi e non vanno committati.

I valori reali devono stare in EAS environment/secrets, GitHub Actions secrets o nel profilo locale non tracciato della persona che esegue la validazione.

## Account Contract

L'account E2E deve essere un utente Supabase Auth email/password:

- email pre-verificata;
- password gestita fuori repo;
- profilo applicativo completo quanto basta per aprire homepage e account;
- `birth_date` sintetico adulto nel profilo applicativo o nei metadata quando il flow attraversa superfici gated per eta', come Quotes;
- nessun privilegio amministrativo;
- nessun dato personale reale;
- stato non distruttivo tra run;
- logout consentito;
- delete-account mai eseguito nei flow gate.

Nome segreto consigliato:

- email: `E2E_TEST_EMAIL`
- password: `E2E_TEST_PASSWORD`

Le flow Maestro devono leggere questi valori dal runner, non da YAML committati.

## Fixture Matrix

Gli id devono rimanere stabili per tutta la finestra release. Se il seed cambia, aggiornare questa matrice e rieseguire `scripts/e2e-contract-check.cjs` prima di modificare i flow.

| Variable                   | Required    | Contract                                                                                                                          |
| -------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `E2E_LEAGUE_ID`            | Yes         | League visibile in home/leagues, con fixture, standings, teams e superfici principali leggibili.                                  |
| `E2E_LEAGUE_COUNTRY_ID`    | Yes         | Country id della league seedata; serve ai flow black-box per espandere la lista campionati per paese.                             |
| `E2E_LEAGUE_SEARCH_TEXT`   | Yes         | Testo stabile che restituisce una entita' discovery seedata tramite `home_search_entities`; per il candidato E2E usa `Everton`.   |
| `E2E_TEAM_ID`              | Yes         | Team seedato nella league; deve aprire overview, roster, statistics, formations o empty contrattuale.                             |
| `E2E_OPPONENT_TEAM_ID`     | Yes         | Secondo team seedato, usabile in fixture upcoming/completed e discovery.                                                          |
| `E2E_PLAYER_ID`            | Yes         | Player collegato a `E2E_TEAM_ID`, con synopsis/statistics/form leggibili o empty contrattuale esplicito.                          |
| `E2E_UPCOMING_FIXTURE_ID`  | Yes         | Fixture non finale nella league, con home/away team stabili e dati sufficienti per match upcoming.                                |
| `E2E_UPCOMING_ROUND`       | Yes         | Round stabile della fixture upcoming; serve ai flow black-box per selezionare il matchday senza dipendere dal clock.              |
| `E2E_COMPLETED_FIXTURE_ID` | Yes         | Fixture finale nella league, con score e dati sufficienti per match completed o empty contrattuali espliciti.                     |
| `E2E_COMPLETED_ROUND`      | Yes         | Round stabile della fixture completed; serve ai flow black-box per aprire il match completed dalla league.                        |
| `E2E_REFEREE_ID`           | Conditional | Richiesto se referee resta release-facing nel P0; altrimenti la superficie deve esporre `screen.<surface>.unavailable`.           |
| `E2E_QUOTES_CONTRACT`      | Yes         | `non_empty` se Quotes e' release-facing con odds; `empty_allowed` solo se il P0 deve verificare empty esplicito.                  |
| `E2E_PREDICTIONS_CONTRACT` | Yes         | `non_empty` se Predictions e' release-facing con cards; `empty_allowed` solo se il P0 deve verificare empty esplicito.            |
| `E2E_QUOTES_FIXTURE_ID`    | Conditional | Richiesto dal flow value surfaces quando `E2E_QUOTES_CONTRACT=non_empty`; deve comparire in `get_league_open_fixtures_with_odds`. |
| `E2E_QUOTES_MARKET_ID`     | Conditional | Richiesto dal flow value surfaces quando `E2E_QUOTES_CONTRACT=non_empty`; mercato selezionabile per `E2E_QUOTES_FIXTURE_ID`.      |
| `E2E_QUOTES_ODD_ID`        | Conditional | Richiesto dal flow value surfaces quando `E2E_QUOTES_CONTRACT=non_empty`; quota visibile dopo match, categoria e mercato.         |

Status richiesti:

- upcoming: status assente o non finale, cioe' non `FT`, `AET`, `PEN`, `FTP` e non prefisso `FT`;
- completed: status finale `FT`, `AET`, `PEN`, `FTP` o prefisso `FT`;
- fixture ids, team ids, player id e referee id devono appartenere allo stesso ambiente.

## Read-only Seed Check

Il repo espone `scripts/e2e-contract-check.cjs` come check read-only. Non crea utenti, non seeda tabelle, non modifica auth e non stampa segreti.

Esecuzione locale, dopo aver caricato valori reali fuori repo:

```powershell
$env:EXPO_PUBLIC_SUPABASE_URL="https://project.supabase.co"
$env:EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_key..."
$env:E2E_TEST_EMAIL="..."
$env:E2E_TEST_PASSWORD="..."
$env:E2E_LEAGUE_ID="..."
$env:E2E_LEAGUE_COUNTRY_ID="..."
$env:E2E_LEAGUE_SEARCH_TEXT="..."
$env:E2E_TEAM_ID="..."
$env:E2E_OPPONENT_TEAM_ID="..."
$env:E2E_PLAYER_ID="..."
$env:E2E_UPCOMING_FIXTURE_ID="..."
$env:E2E_UPCOMING_ROUND="..."
$env:E2E_COMPLETED_FIXTURE_ID="..."
$env:E2E_COMPLETED_ROUND="..."
$env:E2E_QUOTES_CONTRACT="non_empty"
$env:E2E_PREDICTIONS_CONTRACT="non_empty"
node scripts/e2e-contract-check.cjs
```

Per verificare solo che lo script sia disponibile senza toccare rete o segreti:

```powershell
node scripts/e2e-contract-check.cjs --dry-run
```

## Session Reset

Ogni flow che parte da install/sessione pulita deve usare una di queste strategie:

- Maestro `launchApp: { clearState: true }`;
- `npm run android:app:clear` prima di installare o rilanciare;
- logout esplicito a fine flow quando il test attraversa account/sessione.

La pulizia ammessa per P0 e' locale al device/app. Nessun flow P0 deve cancellare account, mutare fixture sportive, scrivere seed o dipendere da cleanup manuale del database.

## Completion Evidence

Bundle completato con:

- progetto Supabase E2E dedicato `sxoipzvinbzdwaopjvha`;
- mini-seed caricato con dataset Premier League 2025/2026 ridotto;
- account `E2E_TEST_EMAIL` creato e profilato fuori repo con `birth_date` sintetico adulto;
- flow value surfaces sbloccato e validato su Quotes con account adulto;
- run positivo di `node scripts/e2e-contract-check.cjs` con `E2E_QUOTES_CONTRACT=non_empty` e `E2E_PREDICTIONS_CONTRACT=non_empty`.

Prossimo passo consigliato: continuare la roadmap E2E da `E2E-BUNDLE-09 Team Player Account Details`.

Nota 2026-05-03: `E2E-BUNDLE-09` usa solo valori non segreti gia' contrattualizzati:
`E2E_LEAGUE_SEARCH_TEXT`, `E2E_TEAM_ID` ed `E2E_PLAYER_ID`. Il flow non richiede
nuove fixture id, non salva preferenze account e non esegue delete account.
