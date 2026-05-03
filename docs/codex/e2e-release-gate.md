# E2E Release Gate

Ultimo aggiornamento: 2026-05-03

Fonte: `docs/codex/e2e-release-roadmap.md`, `E2E-BUNDLE-10 Release Gate, Reports And Flake Hardening`.

## Scope

Il gate release P0 e' Android first e usa solo i flow Maestro gia' stabilizzati:

- `.maestro/p0-01-auth-gate.yml`
- `.maestro/p0-02-login-session.yml`
- `.maestro/p0-02-register-compliance.yml`
- `.maestro/p0-03-homepage-shell-discovery.yml`
- `.maestro/p0-04-league-match-journeys.yml`
- `.maestro/p0-05-league-value-surfaces.yml`
- `.maestro/p0-06-team-player-account-details.yml`

Non aggiungere flow P1, retry generici o quarantene dentro questo gate senza un bundle successivo.

## Prerequisiti

EAS environment `preview` deve contenere:

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `E2E_TEST_EMAIL`
- `E2E_TEST_PASSWORD`

I valori fixture non segreti sono fissati nel workflow EAS e nel contratto dati. Se cambiano, aggiornare prima `docs/codex/e2e-data-account-contract.md`, poi rieseguire `node scripts/e2e-contract-check.cjs`.

Nota operativa 2026-05-03: il progetto EAS e' linkato a `@winalyzeapp/winalyze`
con project id `0c39fd3b-9e77-47a7-98fe-521b6551002d`. La validazione remota
del job Maestro resta bloccata dal piano Expo/EAS corrente: `maestro_test`
richiede un piano a pagamento. Non rimuovere il job Maestro solo per far passare
la validazione, perche' il workflow smetterebbe di essere un gate E2E.

## Run Locale

Prerequisiti locali:

- build Android installabile gia' installata sul device/emulatore;
- Maestro CLI disponibile su `PATH`;
- valori `MAESTRO_E2E_*` caricati nel processo, oppure passati come `-e` al comando Maestro.

Comando gate:

```powershell
npm run e2e:p0:android
```

Output locale:

- report JUnit: `.tmp/maestro/p0-android-junit.xml`
- artifact debug Maestro: `.tmp/maestro/p0-android-artifacts`

La directory `.tmp/` e' ignorata da git e puo' essere rimossa dopo aver raccolto evidenza utile.

## Run EAS

Workflow manuale:

```powershell
npx eas-cli@latest workflow:run .eas/workflows/e2e-p0-android.yml
```

Il workflow esegue:

1. check read-only `scripts/e2e-contract-check.cjs`;
2. build Android `e2e-test` su environment `preview`;
3. Maestro P0 su APK installabile, con JUnit report e screen recording.

Gli artifact sono consultabili nel dettaglio della run EAS. Il job Maestro ha `retries: 0`; un rosso deve essere investigato, non nascosto da rerun automatici.

Se `eas workflow:validate` restituisce `Running maestro_test jobs requires a paid plan`, il blocco e' amministrativo/billing e non di codice.

## Failure Policy

- Un fallimento P0 blocca la release candidate finche' non viene classificato.
- Se il problema e' bug prodotto, correggere il bug e rilanciare il gate completo.
- Se il problema e' dato/contratto E2E, aggiornare il seed o il contratto dati e rilanciare `scripts/e2e-contract-check.cjs` prima dei flow.
- Se il problema e' infrastruttura/device, registrare log, artifact, device, build id e comando usato; rilanciare solo dopo una causa probabile.
- La quarantena richiede issue/rationale esplicito e rimozione dal gate in un bundle dedicato.

## Checklist Release Candidate

- `node scripts/e2e-contract-check.cjs` passa contro `sxoipzvinbzdwaopjvha`.
- APK Android `e2e-test` e' stato buildato con env pubbliche E2E e `SENTRY_DISABLE_AUTO_UPLOAD=true`.
- `npm run e2e:p0:android` passa due volte di fila localmente o il workflow EAS passa sulla build candidata.
- Report JUnit e artifact Maestro della run sono conservati per la candidate.
- Nessun artifact locale con credenziali runner-only resta fuori da `.tmp/` o dagli artifact protetti EAS.
