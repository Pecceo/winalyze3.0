# APP-04 — perimetro della consegna GitHub

## Base e isolamento

Branch `codex/app04-duel-preparation` creato da `origin/master` (`024fb12c8e75efcde0f9668740c47fdd6cc7d962`) nel checkout isolato `C:/winalyze-app04-closeout-20261028`.

Sono esclusi i due commit APP-18 (`acfc4d91`, `648b4e69`), le quattro modifiche locali match/header, la cancellazione preesistente di `android/app/src/main/assets/modules.json`, i kit, l'asset Fredrikstad non tracciato e tutta `provvisoria/`. Il lavoro APP-18 rimane recuperabile nel proprio branch e nelle copie/stash nominati durante la sincronizzazione finale. Backup integrale del diff iniziale in `C:/winalyze-closeout-backup-20261028/all-tracked-before.patch`.

## Perimetro incluso

- Preparazione APP-04, picker, card, store runtime, servizio di sola lettura, test e sei traduzioni.
- Documenti APP-04 del 26 e 28 ottobre, da leggere come evidenze storiche con i relativi limiti.
- Classificazione condivisa degli stati partita e relativi test: dipendenza diretta del resolver della partita ufficiale, estratta senza importare il resto di APP-18.
- Dipendenza Expo Development Client, apertura non silenziosa, schema Android `exp+winalyze` e configurazione Metro per il checkout locale. Il picker riusa la presentazione della searchbar di Leghe e i colori della login.

## Riparazione del prebuild

Gli effetti collaterali del prebuild sono stati rimossi dal checkout principale dopo aver salvato il diff: firma release originale, vincolo NDK per le librerie e risorse native precedenti ripristinati. La PR non cambia `android/app/build.gradle`, `android/build.gradle`, icone o splash. L'unico cambiamento nativo incluso è lo schema di sviluppo aggiunto al filtro esistente, conservando i deep link Auth.

## Limiti

La consegna GitHub non certifica una pubblicazione. Nessuna attività backend, migrazione, deploy, configurazione di produzione o verifica legale è inclusa. Le precedenti osservazioni sul Samsung sono smoke limitati alla build di sviluppo del checkout allora attivo, non una certificazione dispositivo dell'artefatto isolato né una verifica iOS. L'avvio a freddo del client non è certificato.

Il duello libero produce uno snapshot verificato e segnala esplicitamente che l'adattatore downstream non è disponibile: questa integrazione non fa parte del contratto APP-04 di preparazione. La navigazione alla fixture ufficiale è invece implementata tramite l'ingresso partita esistente.

## Gate

I risultati definitivi di lint, typecheck, test locali e CI vengono verificati sul contenuto esatto del branch prima del merge. I workflow richiesti devono avere step realmente eseguiti, non solo job skipped. Lo stato della PR e i risultati post-merge sono consultabili nelle esecuzioni GitHub associate allo SHA.

Verifica locale conclusa il 29 ottobre nel checkout isolato: lint globale e typecheck globale superati; `module:verify -- homepage-duels` superato (15 suite, 67 test); `test:ci` superato (479 suite, 2.231 test, tre snapshot). Coverage globale: statements 67,18%, branches 58,63%, functions 71,27%, lines 70,04%, tutte sopra le soglie del repository. Il mock di consegna del test sessione dichiara esplicitamente l'argomento `PreparedDuel`, senza cambiare le asserzioni o il comportamento.

L'unica suite/test saltata nel run globale è il segnaposto preesistente `team/roster/tests/RosterTabScreen.branching.test.tsx`, dichiarato deprecato e consolidato altrove, identico a master. Tutti i test APP-04 e `matchStatus.test.ts` sono stati eseguiti. Nessun workflow o test è stato disabilitato per questa consegna.
