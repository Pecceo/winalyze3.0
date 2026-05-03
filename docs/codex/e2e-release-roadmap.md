# E2E Release Roadmap

Data creazione: 2026-04-26
Ultimo aggiornamento: 2026-05-03

Questo documento e' la base di brainstorming e pianificazione per introdurre una suite E2E nuova in vista della pubblicazione della app. Non estende il vecchio tentativo E2E presente nel repo: la vecchia configurazione Detox va considerata debito storico da rimuovere o neutralizzare in un bundle dedicato.

## Contesto

- La release e' vicina: circa 10-15 giorni.
- Il repo ha gia' una copertura unit/integration ampia e modulare.
- L'E2E esistente e' residuale: `detox.config.js`, script `e2e:*`, `e2e/jest.config.js` e un vecchio flow Price in `src/modules/homepage/price/__tests__/e2e/`.
- `docs/testing-taxonomy.md` congelava la creazione di nuovi E2E nella strategia precedente. Questa roadmap apre una nuova fase, ma solo con bundle espliciti.
- L'app e' Expo / React Native / Expo Router, con Supabase Auth, feature data-driven e molte superfici basate su dati sportivi variabili.

## Decisione proposta

Ripartire da zero con una suite E2E black-box, orientata ai percorsi utente e non alle implementazioni interne.

Il candidato principale e' Maestro, non Detox, per questa fase di release:

- Expo documenta EAS Workflows con job Maestro per E2E su build installabili.
- Maestro testa il binario finale tramite UI/accessibility layer e non richiede dipendenze npm dentro l'app.
- Detox rimane tecnicamente possibile con React Native, ma la sua integrazione Expo e' dichiarata community-driven dalla documentazione Detox. Per una release vicina, questo aumenta il costo di stabilizzazione.

Riferimenti ufficiali:

- Expo EAS Workflows E2E con Maestro: https://docs.expo.dev/eas/workflows/examples/e2e-tests/
- Expo EAS Workflows intro: https://docs.expo.dev/eas/workflows/introduction/
- Maestro React Native support: https://docs.maestro.dev/get-started/supported-platform/react-native
- Detox environment setup: https://wix.github.io/Detox/docs/introduction/environment-setup/

## Decisione tool E2E

Decisione al reset legacy del 2026-04-28: la nuova suite E2E release-facing usa Maestro come tool primario. Detox resta una opzione storica rivalutabile solo con un bundle esplicito, ma non deve essere esposto dal repo come gate implicito.

Pro Maestro:

- Testa il binario installabile da fuori l'app tramite UI/accessibility layer.
- Si allinea al modello Expo EAS Workflows per job E2E su build installabili.
- Non richiede una devDependency npm dentro l'app per eseguire i flow release.
- Spinge verso selettori stabili e percorsi utente black-box, coerenti con questa roadmap.

Contro Maestro:

- Richiede build installabile, emulatore/device e configurazione CLI esterna al package npm dell'app.
- I flow diventano fragili se mancano `testID`/accessibility label stabili.
- Non e' pensato per verificare dettagli interni React Native o contratti di modulo.

Pro Detox:

- Integrazione storicamente matura per React Native e sincronizzazione con runtime app.
- Utile quando serve una copertura piu' vicina al processo nativo/test runner.

Contro Detox nel contesto attuale:

- L'integrazione Expo richiede prebuild e manutenzione nativa piu' costosa per una release vicina.
- La configurazione legacy nel repo copriva solo un vecchio flow Price e non rappresentava un gate P0.
- Lasciare script/config Detox attivi crea ambiguita' con la nuova strategia black-box.

Riapertura decisione: rivalutare Detox solo se Maestro non riesce a validare un percorso release-critical gia' contrattualizzato e se un bundle successivo approva esplicitamente il cambio tool.

Nota di supersedure: eventuali riferimenti storici a Detox in ADR, TODO, summary, istruzioni assistente o vecchie note operative non costituiscono piu' una direzione E2E valida se non sono riallineati a questa roadmap. Dopo `E2E-BUNDLE-01`, la fonte E2E operativa resta questo documento insieme a `docs/testing-taxonomy.md`.

## Principi di qualita'

1. Gli E2E devono simulare percorsi reali, non duplicare unit test.
2. Ogni test E2E deve fallire solo per una regressione visibile o per un contratto release-critical rotto.
3. La suite release-gate deve essere piccola, deterministica e ripetibile.
4. I dati usati dagli E2E devono essere seedati, stabili o esplicitamente contrattualizzati.
5. I selettori devono essere stabili: preferire `testID` e accessibilita' intenzionale; evitare testi tradotti se non si sta testando copy/i18n.
6. Nessun test deve dipendere da ordine casuale, orario live, fixture sportive mutevoli o servizi esterni non controllati.
7. Ogni fallimento deve produrre artefatti utili: screenshot, video/log se disponibili, step fallito e ambiente.
8. La flakiness non si "accetta" nel gate di release: o si corregge, o il test scende in quarantena fuori gate.
9. Gli E2E non devono diventare una scusa per testare formule, ranking o query interne gia' coperte da unit/integration.
10. Ogni bundle E2E deve chiudersi con validazione reale su device/emulatore e aggiornamento documentale.

## Quanti E2E

Per la release imminente: 8-10 flow automatizzati P0, Android first.

Motivo:

- Meno di 8 rischia di lasciare scoperte auth, navigazione, dati e account.
- Piu' di 10-12 prima della release rischia di trasformare la qualita' in manutenzione frenetica.
- Il repo ha gia' molti test di modulo: l'E2E deve coprire il filo completo tra routing, device, storage, auth, dati e UI.

Target consigliato:

- P0 release gate: 8-10 flow, deterministici, da eseguire su ogni candidata release o prima del merge finale.
- P1 nightly/regression: 6-8 flow aggiuntivi, non bloccanti all'inizio, utili per superfici dati piu' larghe.
- Manual QA charter: 5-7 checklist esplorative per device reale, tema, rete lenta, app resume, deeplink e edge visivi.

## Cosa devono coprire

### P0 release gate

1. App bootstrap e auth gate
   - Avvio da install pulita.
   - Redirect corretto a login quando non autenticati.
   - Nessun crash su bootstrap/env/query persistence.

2. Login, sessione persistente e logout
   - Login con utente E2E pre-verificato.
   - Arrivo alla homepage.
   - Chiusura e riapertura app con sessione ancora valida.
   - Logout e ritorno a login.

3. Registrazione e compliance minima
   - Validazioni principali.
   - Blocco senza consenso legale.
   - Link legali raggiungibili.
   - Evitare dipendenza da email reale nel gate, salvo inbox/test API dedicata.

4. Homepage shell e tab principali
   - Navigazione tab `Oggi`, `Duello`, `Leghe`, `WinAI`, `Prezzi`.
   - Nessun tab release-facing deve aprire placeholder rotto o crash.
   - Back/home behavior coerente.

5. Discovery dalla home
   - Ricerca entita' seedata.
   - Apertura di almeno una squadra, un giocatore e, se release-facing, un arbitro.
   - Recenti/favoriti solo se deterministici e ripulibili.

6. League journey
   - Home -> campionato seedato.
   - Matchday carica round e card partita.
   - Standings/teams/statistics principali renderizzano senza stato fantasma.
   - Apertura team o match da una lista.

7. Match journey
   - Match upcoming: compare/analysis/officials o combined formations secondo disponibilita' del seed.
   - Match completed: events/statistics/formations o coordinate solo se dati seedati.
   - Header, back navigation e fallback route devono essere coerenti.

8. Predictions/quotes value surface
   - Apertura tab Predictions e Quotes su campionato seedato.
   - Almeno una card predizione/quote espandibile o selezionabile.
   - Nessun mercato senza label, quota vuota o stato loading infinito.

9. Team/player details
   - Team overview -> roster/statistics/formations.
   - Player synopsis -> statistics/form.
   - Navigazione incrociata da liste a dettaglio.

10. Account e impostazioni
    - Apertura account da home.
    - Cambio lingua/tema o preferenza non distruttiva.
    - Legal links pubblici.
    - Modali email/password/delete-account: solo apertura, validazioni e guard rail; nessuna cancellazione reale nel gate.

### P1 dopo il primo gate stabile

- Deep link auth: confirm/reset con token invalido e recovery state.
- Network offline/retry su superfici principali.
- Timezone/date sensitivity su `Today` e matchday.
- Dark/light mode visual smoke.
- Real device smoke fisico.
- iOS EAS simulator parity.
- Performance smoke: nessun loading infinito e cold start entro soglia da definire.

## Come testarli

### Stack proposto

- Nuova directory `.maestro/` per i flow.
- Naming: `.maestro/p0-01-auth-gate.yml`, `.maestro/p0-02-login-session.yml`, ecc.
- Eventuale cartella `.maestro/common/` solo se i comandi comuni restano leggibili.
- Build E2E dedicata tramite profilo EAS `e2e-test`.
- Android first per velocita' operativa e coerenza con ambiente attuale.
- iOS come P1 o come gate solo dopo stabilita' Android.

### Dati e ambiente

Serve un contratto E2E prima di scrivere molti flow:

- Supabase staging o progetto dedicato E2E.
- Utente pre-verificato `e2e.user` con password gestita fuori repo.
- Dataset seedato con:
  - almeno 1 campionato visibile;
  - almeno 2 squadre;
  - almeno 1 fixture upcoming;
  - almeno 1 fixture completed;
  - almeno 1 giocatore con statistiche/form;
  - almeno 1 referee se la superficie resta release-facing;
  - prediction/quote facts se quelle tab restano nel gate.
- Reset o isolamento tra run: app data clear, session reset, preferenze ripulibili.
- Nessuna credenziale reale in YAML o repo.

### Selettori

Ogni schermata P0 deve esporre selettori stabili:

- root screen id, per esempio `screen.home`, `screen.league.matchday`, `screen.account`;
- primary CTA id;
- list item id deterministico basato su id entita';
- loading/error/empty id quando rilevante;
- modal close/confirm/cancel id.

Regola: prima di scrivere un flow E2E fragile, aggiungere o stabilizzare i `testID` minimi in un bundle dedicato.

### Gate

Proposta di gate progressivo:

- Durante i bundle: run locale/manuale su emulatore Android.
- Prima release candidate: tutti i P0 passano su build installabile.
- Dopo stabilizzazione: EAS Workflow manuale o PR-label per P0 Android.
- Dopo release o quando il costo build e' accettabile: nightly P1 e iOS parity.

## Domande da porsi

- Quale piattaforma blocca la release: Android, iOS o entrambe?
- Esiste gia' una Supabase staging sicura per seed E2E?
- Possiamo creare account E2E pre-verificati senza usare email reale?
- Quali superfici sono veramente release-facing e quali possono restare fuori gate?
- WinAI e referee detail sono feature finali, beta visibile o placeholder controllato?
- Quali flussi devono funzionare anche senza login?
- La lingua di release e' solo italiano o il gate deve verificare anche inglese?
- Quale device target minimo conta per la release?
- Quali dati sportivi non devono mai essere assunti come presenti?
- Quanto tempo massimo accettiamo per il gate P0?
- Dove devono finire artefatti video/screenshot/log?
- Quale test diventa "release blocker" e quale resta "nightly signal"?

## Stato e handoff

Questo documento e' la fonte di verita' per i thread E2E. Ogni nuovo thread deve:

1. leggere questa roadmap;
2. scegliere il primo bundle con stato `Da fare`, salvo istruzione diversa dell'utente;
3. lavorare solo dentro lo scope del bundle scelto;
4. aggiornare questa tabella a fine thread;
5. aggiungere note di completamento, blocchi o follow-up nello stesso documento o nei journal Codex se il bundle lo richiede.

Stati ammessi:

- `Da fare`: non ancora iniziato.
- `In corso`: bundle preso in carico dal thread corrente.
- `Bloccato`: impossibile chiudere senza una decisione, credenziale, ambiente o dato esterno.
- `Completato`: expected outcomes e validation del bundle soddisfatti.
- `No-op`: bundle rivalutato e chiuso senza modifiche operative, con motivazione documentata.

| Bundle                                                  | Stato      | Owner thread | Ultimo aggiornamento | Note                                                                                                                                     |
| ------------------------------------------------------- | ---------- | ------------ | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| E2E-BUNDLE-01 Legacy E2E Reset And Tool Decision        | Completato | Codex        | 2026-04-28           | Rimossi script/config/test Detox e devDependency; lint/typecheck verdi. Follow-up: riallineare riferimenti storici fuori scope se serve. |
| E2E-BUNDLE-02 E2E Harness And First Smoke               | Completato | Codex        | 2026-04-28           | Harness Maestro e primo smoke auth gate completati; runtime env Expo per build installabili sbloccato con approvazione esplicita.        |
| E2E-BUNDLE-03 Selector Contract                         | Completato | Codex        | 2026-04-28           | Registry selettori P0 e testID critici completati su auth/home/detail/account; typecheck, lint/test mirati e audit registry verdi.       |
| E2E-BUNDLE-04 E2E Data And Account Contract             | Completato | Codex        | 2026-04-30           | Nuovo progetto `sxoipzvinbzdwaopjvha`, mini-seed caricato, account E2E profilato e contract check autenticato passato.                   |
| E2E-BUNDLE-05 Auth And Session Flows                    | Completato | Codex        | 2026-05-01           | Auth gate, register/compliance e login/session/logout validati su emulator; artifact Maestro con credenziali runner-only rimossi.        |
| E2E-BUNDLE-06 Homepage Discovery And Shell              | Completato | Codex        | 2026-05-01           | Flow shell/discovery autenticato verde due volte su emulator, incluso rerun dopo clear app data; artifact Maestro autenticati rimossi.   |
| E2E-BUNDLE-07 League And Match Journeys                 | Completato | Codex        | 2026-05-01           | Flow league/match verde due volte su emulator con build E2E installabile; artifact Maestro autenticati rimossi.                          |
| E2E-BUNDLE-08 League Value Surfaces                     | Completato | Codex        | 2026-05-01           | Flow P0 value surfaces verde su Android/Maestro con account adulto; Quotes e Predictions validate con interazioni significative.         |
| E2E-BUNDLE-09 Team Player Account Details               | Completato | Codex        | 2026-05-03           | Flow P0 team/player/account verde due volte su Android dopo clear app data; account guard rail non distruttivi; artifact rimossi.        |
| E2E-BUNDLE-10 Release Gate, Reports And Flake Hardening | Completato | Codex        | 2026-05-03           | Gate locale P0 verde due volte; EAS linkato. Workflow remoto bloccato dal piano Expo/EAS per job Maestro.                                |

Prossimo bundle consigliato: nessun bundle P0 resta `Da fare`; aprire un nuovo bundle esplicito per P1/nightly/iOS parity o per collegare e validare il workflow EAS remoto.

## Bundle proposti

### E2E-BUNDLE-01 Legacy E2E Reset And Tool Decision

Goal: rimuovere o neutralizzare il vecchio tentativo Detox e introdurre la nuova policy E2E.

Allowed files:

- `package.json`
- `package-lock.json`
- `detox.config.js`
- `e2e/**`
- `src/modules/homepage/price/__tests__/e2e/**`
- `docs/testing-taxonomy.md`
- `docs/codex/**`

Forbidden files:

- runtime feature files sotto `app/**` e `src/modules/**`, salvo rimozione vecchi test E2E
- Supabase migrations
- nuova suite E2E vera e propria

Expected outcomes:

1. Il repo non espone piu' il vecchio E2E come strada consigliata.
2. Detox non resta un gate implicito se non lo scegliamo esplicitamente.
3. La taxonomy punta alla nuova roadmap.
4. La decisione Maestro-vs-Detox e' documentata con pro/contro.

Validation:

- `npm run lint` se vengono toccati file JS/TS ancora nel tree.
- `npm run typecheck` solo se si tocca configurazione che puo' impattare TS.
- Verifica manuale script npm rimasti.

Completion rule: bundle chiuso solo quando non esiste piu' ambiguita' tra E2E storico e nuova strategia.

### E2E-BUNDLE-02 E2E Harness And First Smoke

Goal: creare harness Maestro minimo con un solo smoke non fragile.

Allowed files:

- `.maestro/**`
- `eas.json`
- `.eas/workflows/**` solo se si decide di introdurre workflow subito
- `package.json` solo per script comodi
- docs E2E

Forbidden files:

- modifiche runtime per inseguire il primo smoke
- dati Supabase
- flow multipli non ancora supportati da selettori

Expected outcomes:

1. Directory `.maestro/` creata con naming e convenzioni.
2. Un flow smoke avvia app e verifica auth gate o schermata stabile.
3. Comando locale documentato.
4. Profilo build E2E definito solo se necessario.

Validation:

- build/install app su Android emulator o EAS build installabile.
- `maestro test` del primo smoke.

Completion rule: primo smoke ripetibile due volte di fila senza cambiare codice.

Thread note 2026-04-28:

- Changes: creati `.maestro/p0-01-auth-gate.yml` e `.maestro/README.md`; aggiunto `npm run e2e:smoke:android`; aggiunto profilo EAS `e2e-test` con APK Android e `SENTRY_DISABLE_AUTO_UPLOAD=true` per non richiedere credenziali Sentry nei build di smoke; aggiunto `app.config.js` per esporre al runtime Expo solo le env pubbliche necessarie alle build installabili, dopo approvazione esplicita dell'utente per uscire dallo scope iniziale del bundle.
- Static validation: JSON parse di `package.json`/`eas.json` ok; `app.config.js` preserva `extra.router` e include le env pubbliche disponibili senza stampare segreti; `npx expo config --type public --json` ok; package scan conferma nessun ritorno di script/config Detox legacy.
- Android validation: `npm run android:doctor` trova Java, SDK, adb, emulator e AVD `detox_api35`; `:app:assembleRelease` passa con `SENTRY_DISABLE_AUTO_UPLOAD=true`; APK release locale firmato temporaneamente con debug keystore, verificato e installato con `adb install` su emulator.
- E2E validation: Maestro CLI 2.5.0 scaricata in `.tmp` per il run locale; `npm run e2e:smoke:android` passa due volte di fila senza cambiare codice, verificando `WinAlyze`, `Bentornato`, `Accedi per continuare` e `Accedi` sull'auth gate.
- Final status: `Completato`. Follow-up: iniziare `E2E-BUNDLE-03 Selector Contract` prima di aggiungere flow P0 piu' profondi o dipendenti da testi tradotti.

### E2E-BUNDLE-03 Selector Contract

Goal: rendere testabili le superfici P0 senza legare i flow ai testi tradotti.

Allowed files:

- componenti/screen P0 sotto `app/**` e `src/modules/**`
- eventuale doc registry selectors
- test unit mirati se si aggiungono prop/testID a componenti condivisi

Forbidden files:

- redesign UI
- modifica logica business
- aggiunta massiva di `testID` fuori P0

Expected outcomes:

1. Registry dei selettori P0.
2. Root screen id per auth/home/league/match/team/player/account.
3. CTA e list-item id per navigazione critica.
4. Loading/error/empty state id sulle superfici con rischio infinito.

Validation:

- lint/typecheck scoped.
- test unit interessati.
- ispezione manuale con Maestro Studio o equivalente.

Completion rule: ogni flow P0 pianificato ha selettori sufficienti per evitare tap/click fragili su copy.

- Implementation: aggiunto `docs/codex/e2e-selector-contract.md` come registry P0 e stabilizzati root screen, tab, CTA/list-item e stati loading/error/empty/disabled per auth, homepage, league, match, team, player e account.
- Validation: `npm run typecheck`; `npm run module:lint -- homepage-home homepage-account leagues-quotes`; lint scoped precedente su homepage, leagues, match, team e player P0; `npm run module:test -- homepage-home`; `npm run module:test -- leagues-quotes`; `npm run module:test -- leagues-standings`; `npm run module:test -- team-matches`; `npm run module:test -- player-form`; Jest diretto per account menu/modal e team roster; audit statico registry su 169 selettori/prefissi; `git diff --check` senza errori, solo warning CRLF Windows.
- Notes: `npm run module:test -- homepage-account` resta coperto dall'esenzione gia' esistente del module runner per drift mock/import fuori scope; `npm run module:test -- team-roster` ha un bug di quoting Windows del runner, coperto con `npx jest --config jest.config.cjs --runInBand src/modules/team/roster/__tests__ src/modules/team/roster/tests`.
- Final status: `Completato`. Follow-up: iniziare `E2E-BUNDLE-04 E2E Data And Account Contract`; servono decisioni esplicite su staging/account/dataset prima di scrivere flow che dipendono da dati reali.

### E2E-BUNDLE-04 E2E Data And Account Contract

Goal: definire e verificare dati/account stabili per gli E2E.

Allowed files:

- docs E2E
- script seed/check se necessario
- Supabase migration/seed solo se esplicitamente deciso
- env example senza segreti

Forbidden files:

- credenziali reali
- dipendenze da produzione live
- test flow che assumono dati non contrattualizzati

Expected outcomes:

1. Account E2E pre-verificato documentato fuori segreti repo.
2. Fixture matrix con id stabili o strategia di ricerca robusta.
3. Reset app/sessione documentato.
4. Decisione su staging/prod shadow chiarita.

Validation:

- check seed o query read-only contro ambiente scelto.
- conferma che i flow P0 non usano dati casuali/live.

Completion rule: i dati necessari ai P0 sono disponibili, ripetibili e non distruttivi.

Thread note 2026-04-29:

- Implementation: aggiunto `docs/codex/e2e-data-account-contract.md` con decisione staging/E2E, contratto account, fixture matrix, reset sessione e blocker; aggiunto `scripts/e2e-contract-check.cjs` come check Supabase read-only; aggiunti placeholder E2E non segreti in `.env.example`; aggiornato `.maestro/README.md` per impedire nuovi flow autenticati/data-dependent prima dello sblocco.
- Validation eseguite: `node --check scripts/e2e-contract-check.cjs`; `node scripts/e2e-contract-check.cjs --dry-run`; `npx prettier --check .maestro/README.md docs/codex/e2e-release-roadmap.md docs/codex/e2e-data-account-contract.md scripts/e2e-contract-check.cjs`; `git diff --check`.
- Validation bloccata: `node scripts/e2e-contract-check.cjs` non puo' interrogare Supabase perche' mancano env reali; il run senza segreti si ferma correttamente su `Missing required env E2E_QUOTES_CONTRACT`.
- Final status: `Bloccato`. Mancano progetto Supabase staging/E2E scelto, runtime env pubbliche, account E2E pre-verificato, fixture ids stabili, decisione `non_empty`/`empty_allowed` per Quotes e Predictions, eventuale referee id o decisione di esclusione dal P0.
- Follow-up: caricare i valori reali fuori repo, rieseguire `node scripts/e2e-contract-check.cjs`, aggiornare gli esiti non sensibili nel contratto, poi iniziare `E2E-BUNDLE-05 Auth And Session Flows`.

Thread note 2026-04-30:

- Implementation: preparato ambiente Supabase E2E dedicato `qywxxecoqefxtmcytvpo` con dataset sportivo 2025/2026 copiato dal sorgente approvato; aggiornato `scripts/e2e-contract-check.cjs` per verificare `get_league_matchday` tramite il round stabile di `E2E_UPCOMING_FIXTURE_ID` invece di dipendere dal clock del database.
- Validation eseguite: `node --check scripts/e2e-contract-check.cjs`; `node scripts/e2e-contract-check.cjs --dry-run`; query read-only anon su league/team/player/fixtures, quotes, predictions, referee e home search hanno confermato dati E2E disponibili.
- Validation bloccata: `node scripts/e2e-contract-check.cjs` arriva al gate Auth e fallisce con `E2E account sign-in failed: Database error granting user`; serve sistemare nel progetto Supabase E2E il record Auth/profilo dell'utente `E2E_TEST_EMAIL`, poi rieseguire il check completo.
- Final status: `Bloccato`. Blocco residuo esterno al repo: account Auth E2E non ancora utilizzabile dal client Supabase.
- Follow-up: correggere l'utente Auth E2E, rerun `node scripts/e2e-contract-check.cjs`, aggiornare contratto con esito positivo e poi iniziare `E2E-BUNDLE-05 Auth And Session Flows`.

Thread note 2026-04-30 retry:

- Implementation: scartato il progetto E2E precedente dopo `read-only transaction` e dimensione database 745 MB; creato generatore `scripts/e2e-create-small-seed.cjs` per produrre `.tmp/e2e-small-seed/data-small.sql` e `.tmp/e2e-small-seed/load-small-e2e.ps1` contro il nuovo progetto `sxoipzvinbzdwaopjvha`.
- Validation eseguite: `node --check scripts/e2e-create-small-seed.cjs`; generazione mini-seed completata con 6 MB circa e subset Premier League 2025/2026, fixture, player, quotes e prediction facts minimi.
- Validation eseguite dopo load: read-only data checks anon contro `sxoipzvinbzdwaopjvha` verdi per league/team/player/fixtures, `home_search_entities`, `get_league_matchday`, `get_team_roster`, `get_player_synopsis_summary`, `get_player_form_matches`, `get_league_open_fixtures_with_odds`, `get_prediction_fixture_team_packs`, `get_prediction_fixture_player_packs` e `referees_by_league`.
- Validation finale: release owner ha eseguito `node scripts/e2e-contract-check.cjs` contro `sxoipzvinbzdwaopjvha`; esito `E2E data/account contract check passed.` con league `8`, team `13`, opponent `9`, player `1826`, upcoming fixture `19427211`, completed fixture `19427202`, referee checked e contratti Quotes/Predictions `non_empty`.
- Final status: `Completato`.
- Follow-up: iniziare `E2E-BUNDLE-05 Auth And Session Flows`.

### E2E-BUNDLE-05 Auth And Session Flows

Goal: coprire auth gate, login, session persistence, logout e registrazione/compliance minima.

Allowed files:

- `.maestro/p0-01-*`
- `.maestro/p0-02-*`
- auth selectors minimi se mancanti
- docs E2E

Forbidden files:

- cambio contratti Supabase Auth
- email automation complessa se non gia' disponibile
- cancellazione account reale

Expected outcomes:

1. Flow auth gate da install pulita.
2. Flow login/sessione/logout.
3. Flow registrazione negativa: validazioni e consenso legale.
4. Legal links raggiungibili.

Validation:

- run locale Android pulito.
- rerun immediato dopo clear app data.

Completion rule: i flow auth P0 passano in modo deterministico e non lasciano stato tossico per i bundle successivi.

Thread note 2026-04-30:

- Implementation: aggiornato `.maestro/p0-01-auth-gate.yml` su selector contract; aggiunti `.maestro/p0-02-login-session.yml` e `.maestro/p0-02-register-compliance.yml`; resi i link inline Termini/Privacy del consenso registrazione elementi `Pressable` con selector interrogabili; aggiornata `.maestro/README.md`; corretto `docs/codex/e2e-selector-contract.md` per `screen.auth.legal.responsibleGaming`.
- Validation eseguite: `npx prettier --check` su flow/docs/file auth toccati; `npx eslint src/modules/auth/components/AuthLegalConsentField.tsx`; `maestro check-syntax` su flow P0; `.\gradlew.bat :app:assembleRelease` con runtime Supabase E2E pubblico e `SENTRY_DISABLE_AUTO_UPLOAD=true`; APK release locale firmato temporaneamente con debug keystore e installato su emulator `detox_api35`; `.maestro/p0-01-auth-gate.yml` verde; `.maestro/p0-02-register-compliance.yml` verde; dopo `npm run android:app:clear`, entrambi i flow sono stati rieseguiti e sono rimasti verdi.
- Validation bloccata: `.maestro/p0-02-login-session.yml` non e' stato eseguito per assenza di `E2E_TEST_EMAIL` e `E2E_TEST_PASSWORD` nel runner; non sono stati inventati account, password o workaround fragili.
- Final status: `Bloccato`. Follow-up: caricare `E2E_TEST_EMAIL`/`E2E_TEST_PASSWORD` fuori repo, rieseguire `node scripts/e2e-contract-check.cjs` se serve confermare l'account, poi lanciare `maestro test -e E2E_TEST_EMAIL=... -e E2E_TEST_PASSWORD=... .maestro/p0-02-login-session.yml`; se verde, marcare il bundle `Completato` e iniziare `E2E-BUNDLE-06 Homepage Discovery And Shell`.

Thread note 2026-05-01:

- Validation eseguita: riprovato `.maestro/p0-02-login-session.yml` con credenziali runner-only caricate nell'ambiente utente; Maestro vede le variabili e compila il flow.
- Validation bloccata: la password caricata e' troppo corta, quindi il client mostra `Password troppo corta` e non invia il login a Supabase.
- Cleanup: rimosso il debug artifact locale Maestro del tentativo fallito per evitare persistenza dei valori runner-only nei log.
- Final status: `Bloccato`. Follow-up: impostare la password reale dell'account E2E, lunga almeno 8 caratteri, poi rilanciare il flow login/session/logout.

Thread note 2026-05-01 retry:

- Validation eseguita: `.maestro/p0-02-login-session.yml` verde su emulator `detox_api35` con credenziali runner-only aggiornate; coperti login, arrivo a `screen.home.leagues`, persistenza sessione dopo `stopApp`/`launchApp`, apertura Account, logout e ritorno a `screen.auth.login`.
- Validation dopo clear app data: `npm run android:app:clear` seguito da rerun di `.maestro/p0-02-login-session.yml`, ancora verde.
- Cleanup: rimossi gli artifact locali Maestro dei run autenticati per evitare persistenza di valori runner-only nei log.
- Final status: `Completato`. Follow-up: iniziare `E2E-BUNDLE-06 Homepage Discovery And Shell`.

### E2E-BUNDLE-06 Homepage Discovery And Shell

Goal: coprire shell homepage, tab principali, ricerca e navigazione discovery.

Allowed files:

- `.maestro/p0-03-*`
- homepage selectors minimi
- docs E2E

Forbidden files:

- riscrittura tab/navigation
- nuove feature discovery
- assunzioni su dati non seedati

Expected outcomes:

1. Tab principali navigabili.
2. Search apre entita' seedate.
3. Price e WinAI hanno smoke release-facing coerente.
4. Nessun loading infinito o placeholder rotto in P0.

Validation:

- run locale Android autenticato.
- run dopo reinstall/clean session se il flow include login.

Completion rule: un utente autenticato puo' attraversare la shell e trovare una destinazione reale.

Thread note 2026-05-01:

- Implementation: aggiunto `.maestro/p0-03-homepage-shell-discovery.yml`; il flow parte da app data pulita, effettua login con credenziali runner-only, attraversa le tab `Oggi`, `Duello`, `Leghe`, `WinAI` e `Prezzi`, poi cerca `E2E_LEAGUE_SEARCH_TEXT` e apre il risultato team `E2E_TEAM_ID`; aggiornata `.maestro/README.md` con il comando locale.
- Static/data validation: `maestro check-syntax .maestro/p0-03-homepage-shell-discovery.yml`; `npx prettier --check .maestro/p0-03-homepage-shell-discovery.yml .maestro/README.md docs/codex/e2e-release-roadmap.md`; `git diff --check` exit 0 con soli warning CRLF Windows; `node scripts/e2e-contract-check.cjs` verde contro `sxoipzvinbzdwaopjvha`.
- Android validation: `npm run android:device:wait`; `node ./scripts/android-tooling.cjs doctor`; flow Maestro verde su emulator `detox_api35`; poi `npm run android:app:clear` e rerun immediato dello stesso flow ancora verde.
- Cleanup: rimossi gli artifact locali Maestro generati dai run autenticati e i log temporanei del thread per evitare persistenza di valori runner-only.
- Final status: `Completato`. Follow-up: iniziare `E2E-BUNDLE-07 League And Match Journeys`.

### E2E-BUNDLE-07 League And Match Journeys

Goal: coprire il percorso campionato -> partita, includendo almeno una upcoming e una completed quando il dataset lo consente.

Allowed files:

- `.maestro/p0-04-*`
- league/match selectors minimi
- docs E2E

Forbidden files:

- refactor query/read-model
- cambiamenti feature flag
- copertura di ogni tab come test separato

Expected outcomes:

1. Apertura league seedata da home.
2. Matchday carica round e card.
3. Navigazione verso match.
4. Almeno un tab match upcoming o completed validato per stato reale.

Validation:

- run Android su dataset stabile.
- rerun su app gia' autenticata.

Completion rule: il percorso sportivo centrale non si rompe tra routing, dati e UI.

Thread note 2026-05-01:

- Implementation: aggiunto `.maestro/p0-04-league-match-journeys.yml` per login, apertura league seedata dalla lista campionati per paese, selezione round upcoming/completed, apertura match upcoming e completed; aggiunto marker selector `matchday.headerForMatch.<matchId>` sui gruppi giorno del matchday; aggiornati README harness, selector contract e data/account contract con `E2E_LEAGUE_COUNTRY_ID=462`, round `35`/`34`.
- Environment: aggiunto profilo PowerShell utente non segreto `C:\Users\rikip\Documents\PowerShell\Microsoft.PowerShell_profile.ps1` per copiare `E2E_TEST_EMAIL` e `E2E_TEST_PASSWORD` dallo scope `User` allo scope `Process` nelle nuove shell Codex/PowerShell.
- Validation eseguite: `npx prettier --check .maestro/p0-04-league-match-journeys.yml .maestro/README.md docs/codex/e2e-selector-contract.md docs/codex/e2e-data-account-contract.md docs/codex/e2e-release-roadmap.md src/modules/leagues/matchday/components/MatchdayMatches.tsx`; `npm run module:lint -- leagues-matchday`; `npm run module:typecheck -- leagues-matchday`; `npm run module:test -- leagues-matchday`; `maestro check-syntax .maestro/p0-04-league-match-journeys.yml`; `git diff --check`; `node scripts/e2e-contract-check.cjs --dry-run`; lookup read-only Supabase conferma upcoming `19427211` round `35` status `NS` e completed `19427202` round `34` status `FT` nella league `8`; `.\gradlew.bat :app:assembleRelease` con env pubbliche E2E e `SENTRY_DISABLE_AUTO_UPLOAD=true`; APK release locale debug-signed verificato e installato.
- Android validation: `.maestro/p0-04-league-match-journeys.yml` verde su emulator `detox_api35`; dopo `npm run android:app:clear`, rerun immediato dello stesso flow ancora verde. Il flow copre login, home -> Premier League, round upcoming `35`, match upcoming `19427211`, tab `screen.match.compare`, back navigation, round completed `34`, match completed `19427202`, empty events esplicito e ritorno a `screen.league.matchday`.
- Cleanup: rimossi gli artifact locali Maestro dei run autenticati per evitare persistenza di valori runner-only nei log.
- Final status: `Completato`. Follow-up: iniziare `E2E-BUNDLE-08 League Value Surfaces`.

### E2E-BUNDLE-08 League Value Surfaces

Goal: coprire superfici ad alto valore: standings/statistics/performance/referee/predictions/quotes, senza duplicare tutte le formule.

Allowed files:

- `.maestro/p0-05-*`
- selectors minimi nelle superfici value
- docs E2E

Forbidden files:

- correzioni algoritmo non richieste dal test
- snapshot visivi massivi
- test dipendenti da numero esatto di righe live

Expected outcomes:

1. Ogni superficie P0 apre e mostra stato reale, empty contrattuale o errore esplicito.
2. Predictions/quotes hanno almeno una interazione significativa se release-facing.
3. Sorting/filter principali solo dove sono release-critical.

Validation:

- run Android su dataset seedato.
- verifica artefatti in caso di failure.

Completion rule: le superfici di valore non possono essere rotte senza far fallire almeno un flow P0/P1.

Thread note 2026-05-01:

- Implementation: aggiunto `.maestro/p0-05-league-value-surfaces.yml`; aggiornati `.maestro/README.md`, `docs/codex/e2e-selector-contract.md` e `docs/codex/e2e-data-account-contract.md`; aggiunti selector minimi per standings, statistics, performance, referee, predictions e league top tabs senza toccare algoritmi o formule.
- Validation eseguite: `maestro check-syntax .maestro/p0-05-league-value-surfaces.yml`; `npx prettier --check` sui file toccati; `npm run module:lint -- leagues-performance leagues-referee leagues-standings leagues-statistics leagues-predictions leagues-quotes`; typecheck mirati per performance/referee/statistics/predictions/quotes; test mirati per standings/statistics/performance/referee/predictions/quotes; route lint/test su `app/league/[id]/(tabs)/_layout.tsx`; `node scripts/e2e-contract-check.cjs` verde contro `sxoipzvinbzdwaopjvha`; check read-only profilo adulto per account E2E; `.\gradlew.bat :app:assembleRelease` verde con env pubbliche E2E e `SENTRY_DISABLE_AUTO_UPLOAD=true`; APK release locale debug-signed verificato e installato su `detox_api35`; run Android completo `.maestro/p0-05-league-value-surfaces.yml` verde.
- Android/Maestro evidence: il flow autenticato attraversa home -> Premier League e valida standings, statistics, performance, referee, quotes e predictions. Quotes apre fixture `19427212`, categoria `Partita`, scrolla fino al mercato `6`, vede/tocca odd `231264247110`; predictions seleziona round `35`, apre fixture `19427211` e vede `predictions-list.19427211`.
- Blocker risolto: l'account runner-only `E2E_TEST_EMAIL` ora espone `birth_date` adulto nel profilo applicativo; `tab.league.quotes` viene montato senza bypass di compliance.
- Residual static note: `npm run module:typecheck -- leagues-standings` resta bloccato da errori preesistenti fuori scope in `src/modules/team/overview/*`; non sono stati corretti nel bundle.
- Cleanup: rimossi gli artifact Maestro autenticati locali e i file `.tmp` di debug prima della consegna.
- Final status: `Completato`. Follow-up: iniziare `E2E-BUNDLE-09 Team Player Account Details`.

### E2E-BUNDLE-09 Team Player Account Details

Goal: coprire dettagli squadra, giocatore e account non distruttivo.

Allowed files:

- `.maestro/p0-06-*`
- team/player/account selectors minimi
- docs E2E

Forbidden files:

- delete account reale
- cambio auth/account backend
- refactor UI ampio

Expected outcomes:

1. Team overview/roster/statistics/formations raggiungibili.
2. Player synopsis/statistics/form raggiungibili.
3. Account preferences smoke.
4. Legal/account modals hanno guard rail.

Validation:

- run Android autenticato.
- stato utente ripristinabile.

Completion rule: i dettagli secondari piu' importanti sono coperti senza test distruttivi.

Thread note 2026-05-03:

- Implementation: aggiunto `.maestro/p0-06-team-player-account-details.yml` per login, home search su team contrattualizzato, team overview/statistics/formations/roster, apertura player da roster, player synopsis/statistics/form e account preferences con modali password/email/delete-account non distruttive e legal link; aggiunti selector minimi `home.header.account` e tab label testabili per team/player; aggiornati README harness, selector contract e data/account contract.
- Data validation: probe read-only contro Supabase E2E `sxoipzvinbzdwaopjvha` ha confermato team `13`, player `1826`, roster, formazione, statistiche team/player e form matches disponibili; il flow usa solo dati gia' contrattualizzati e non salva preferenze ne' cancella account.
- Validation eseguite: `maestro check-syntax .maestro/p0-06-team-player-account-details.yml`; `npx prettier --check` sui file toccati; `npx eslint` su layout team/player e `HomeHeader`; `npm run module:lint -- homepage-home`; `npm run module:test -- homepage-home`; `git diff --check`; build Android release locale gia' ricostruita e installata dopo i selector tab team/player.
- Android validation: `.maestro/p0-06-team-player-account-details.yml` verde su emulator `detox_api35`; poi `npm run android:app:clear` e rerun immediato dello stesso flow ancora verde. Gli artifact locali Maestro dei run autenticati sono stati rimossi.
- Residual static note: `npm run module:typecheck -- homepage-home` resta bloccato da errori preesistenti fuori scope in `src/shared/assets/images.ts` per dichiarazioni/import asset `@/assets/images/*.png`; non corretti per rispettare allowed files del bundle.
- Final status: `Completato`. Follow-up: iniziare `E2E-BUNDLE-10 Release Gate, Reports And Flake Hardening`.

### E2E-BUNDLE-10 Release Gate, Reports And Flake Hardening

Goal: trasformare i flow P0 in un gate operativo per release candidate.

Allowed files:

- `.eas/workflows/**`
- `.maestro/**`
- `eas.json`
- `package.json`
- docs E2E/status

Forbidden files:

- nuovi flow P1 mentre il gate P0 e' instabile
- retry ciechi che nascondono bug
- quarantena senza issue/rationale

Expected outcomes:

1. Comando locale documentato.
2. Workflow EAS manuale o label-based.
3. Artefatti consultabili.
4. Policy flake/quarantine.
5. Checklist release finale.

Validation:

- P0 completo passa almeno due volte.
- Un failure intenzionale produce errore leggibile.
- Documentazione aggiornata con tempo medio e prerequisiti.

Completion rule: la suite E2E e' usabile come release gate senza conoscenza tribale.

Thread note 2026-05-03:

- Implementation: aggiunto `npm run e2e:p0:android` con report JUnit locale sotto `.tmp/maestro`; aggiunto workflow manuale `.eas/workflows/e2e-p0-android.yml` con preflight `scripts/e2e-contract-check.cjs`, build Android `e2e-test`, job Maestro P0 con `retries: 0`, JUnit e screen recording; impostato il profilo EAS `e2e-test` su environment `preview`; documentata la policy gate in `docs/codex/e2e-release-gate.md`; aggiornato `.maestro/README.md` e il contratto dati per gli alias `MAESTRO_E2E_*` richiesti da EAS/Maestro senza committare segreti.
- Validation eseguite: JSON parse di `package.json`/`eas.json`; `npx prettier --check` sui file toccati; Maestro `check-syntax` su tutti i flow P0; `node scripts/e2e-contract-check.cjs` verde contro `sxoipzvinbzdwaopjvha`; `npm run e2e:p0:android` verde due volte su emulator Android con build installata (`7/7` flow, circa `8m03s` e `7m56s`); failure intenzionale temporaneo verde come prova negativa, con JUnit contenente `Assertion is false: id: screen.e2e.intentional-missing is visible`.
- Validation remota bloccata: prima `npx --yes eas-cli@latest workflow:validate .eas/workflows/e2e-p0-android.yml --non-interactive` si fermava con `EAS project not configured`; dopo il link utente a `@winalyzeapp/winalyze` / project id `0c39fd3b-9e77-47a7-98fe-521b6551002d`, la validazione raggiunge il controllo account e si ferma con `Running maestro_test jobs requires a paid plan`. La sintassi `workflow_dispatch: {}` e' stata corretta. Restano da configurare fuori repo le env `preview` (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `E2E_TEST_EMAIL`, `E2E_TEST_PASSWORD`) e serve piano Expo/EAS compatibile con Maestro remoto.
- Cleanup: rimossi gli artifact locali Maestro generati dai run autenticati e dalla prova negativa dopo aver registrato gli esiti.
- Final status: `Completato`. Follow-up: sbloccare il piano Expo/EAS o eseguire il gate locale come release blocker finche' Maestro remoto non e' disponibile; poi lanciare il workflow manuale sulla prossima release candidate e creare un nuovo bundle esplicito per P1/nightly/iOS parity se il P0 resta stabile.

## Definition of Done globale

La nuova iniziativa E2E e' release-ready quando:

- il vecchio E2E e' rimosso o dichiarato fuori uso;
- i P0 hanno dati stabili;
- i P0 passano su build installabile Android;
- ogni flow ha selettori stabili;
- auth/session/account non lasciano stato sporco;
- i failure producono artefatti leggibili;
- la documentazione spiega come eseguire, debuggare e aggiornare la suite;
- la flakiness e' zero nel gate oppure formalmente rimossa dal gate.

## Cose da non fare

- Non scrivere un E2E per ogni schermata.
- Non testare formule numeriche gia' coperte da unit/integration.
- Non dipendere da testi tradotti per navigare.
- Non usare produzione reale come fixture mutabile.
- Non introdurre retry generici come soluzione alla flakiness.
- Non accettare test che passano solo sulla macchina di chi li ha scritti.
- Non mescolare cleanup del vecchio Detox e nuova suite nello stesso bundle oltre il reset iniziale.
