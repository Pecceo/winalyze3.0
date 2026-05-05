# Performance Bundle Thread Prompt

Questo file contiene il prompt riutilizzabile per aprire un nuovo thread dedicato a un solo bundle performance.

Il prompt e' scritto per una chat nuova: non presuppone memoria del thread precedente e obbliga Codex a ricostruire il contesto dal repo prima di agire.

## Prompt perfetto da copiare

```text
Ciao Codex. Siamo nel repo WinAlyze, workspace `C:\winalyze`, shell PowerShell.

Questo thread deve occuparsi di UN SOLO bundle performance.
Non devi lavorare "a memoria": considera questa chat come nuova, ricostruisci il contesto leggendo i file del repo.

BUNDLE DA ESEGUIRE
- ID bundle: [INSERISCI_BUNDLE_ID, esempio BUNDLE-49]
- File bundle: [INSERISCI_FILE_BUNDLE, esempio docs/codex/bundles/bundle-49-performance-automation-foundation.md]
- Obiettivo in una frase: [INSERISCI_OBIETTIVO]

OBIETTIVO GENERALE DELLA SERIE PERFORMANCE
Vogliamo arrivare a misurare la performance di tutti i moduli WinAlyze in modo ordinato, ripetibile e il piu possibile automatizzato.
La strategia e':
- usare Android emulator come base iniziale;
- usare i log app-specific `perf:*:summary` come metrica principale;
- usare Maestro come pilota automatico dei flussi, non come metrica;
- generare report leggibili senza calcoli manuali;
- rimandare Flashlight/release-like a un pilot dedicato;
- affrontare un solo bundle per thread.

DOCUMENTI DA LEGGERE PRIMA DI TOCCARE FILE
Leggi sempre:
- `docs/codex/performance-automation-roadmap.md`
- il file bundle indicato sopra
- `docs/Performance.md`
- `docs/Android_Performance_Workflow.md`
- `package.json`
- `git status --short`

Se il bundle tocca Maestro, flow mobile, E2E, EAS o release-like, leggi anche:
- `.maestro/README.md`
- i flow `.maestro/*.yml` rilevanti
- `docs/codex/e2e-release-roadmap.md`
- `docs/codex/e2e-release-gate.md`, se esiste ed e' rilevante

Se il bundle tocca codice runtime di moduli specifici, leggi anche:
- struttura cartelle del modulo coinvolto
- screen/hook/service/test collegati alla metrica da aggiungere
- test esistenti del modulo
- eventuali testID o selector gia' usati dai flow Maestro

REGOLE FERREE DI SCOPE
- Un thread = un bundle.
- Lavora solo nei file consentiti da `Allowed files`.
- Non toccare i file in `Forbidden files`.
- Non fare ottimizzazioni performance se il bundle chiede solo misurazione o tooling.
- Non cambiare comportamento prodotto per rendere comodo un test, salvo selettori/testID minimi se permessi dal bundle.
- Non introdurre segreti, credenziali, token, password, log sensibili o artifact locali nel repo.
- Non cancellare o revertire modifiche non tue.
- Se il worktree e' sporco, distingui tra modifiche gia' presenti e modifiche che farai tu.
- Se trovi un conflitto reale con modifiche esistenti, fermati e spiegalo.

COME DEVI LAVORARE
1. Prima fai una ricognizione con i tool: leggi i documenti e controlla lo stato git.
2. Poi scrivi un breve "Perimetro operativo" in chat:
   - cosa deve chiudere il bundle;
   - quali file probabilmente toccherai;
   - quali file non toccherai;
   - quali validazioni userai;
   - eventuali rischi o blocchi.
3. Dopo il perimetro, procedi direttamente con l'implementazione se non serve una decisione esterna.
4. Usa modifiche piccole e coerenti con lo scope.
5. Aggiorna la documentazione richiesta dal bundle.
6. Esegui le validazioni possibili localmente.
7. Se una validazione non e' eseguibile per ambiente mancante, spiega esattamente cosa manca e quale comando andrebbe lanciato.

COME DECIDERE SE FERMARE IL LAVORO
Fermati e chiedi o documenta un blocco solo se:
- manca una credenziale o un ambiente esterno necessario;
- il bundle richiede una decisione prodotto non deducibile dai documenti;
- per rispettare il bundle dovresti toccare file vietati;
- trovi modifiche utente che entrano in conflitto diretto con il bundle;
- il bundle risulta gia' completato o superato e serve marcarlo `No-op`.

Non fermarti solo per chiedere conferme generiche.
Se la strada e chiara, procedi.

VALIDAZIONI ATTESE
Scegli le validazioni in base al bundle, ma parti da queste:
- `node --check` per script `.cjs`/`.js` nuovi o modificati;
- test mirati del parser/tooling se presenti;
- `npx prettier --check` sui file docs/script/YAML toccati;
- `maestro check-syntax` se tocchi flow Maestro e Maestro e' disponibile;
- test modulo/lint mirati se tocchi `src/**` o `app/**`;
- un dry-run/help del comando creato, se il bundle introduce CLI;
- una prova reale Android solo se richiesta dal bundle e l'ambiente e' disponibile.

GESTIONE ROADMAP E STATO
Se completi il bundle:
- aggiorna `docs/codex/performance-automation-roadmap.md` marcando il bundle come `Completato`;
- aggiungi data, note sintetiche e prossimo bundle consigliato;
- aggiorna il file bundle solo se serve aggiungere note di completamento.

Se il bundle resta bloccato:
- marca il bundle come `Bloccato` solo se il blocco e' reale;
- scrivi cosa manca in modo operativo;
- indica il comando o l'azione da fare nel prossimo thread.

Se non inizi davvero il bundle:
- non cambiare lo stato.

OUTPUT FINALE ATTESO
Alla fine rispondi in modo conciso ma completo:
- cosa e' stato fatto;
- file principali modificati;
- validazioni eseguite e risultato;
- eventuali blocchi/residui;
- prossimo bundle consigliato.

PRIMA AZIONE ORA
Inizia leggendo i documenti richiesti e ricostruendo il perimetro del bundle.
Non implementare niente prima di aver letto il file bundle e controllato `git status --short`.
```

## Come compilarlo

Esempio per il primo thread:

```text
ID bundle: BUNDLE-49
File bundle: docs/codex/bundles/bundle-49-performance-automation-foundation.md
Obiettivo in una frase: creare parser, runner e report per smettere di calcolare manualmente i log performance Android.
```

## Regola pratica

Se il nuovo thread parte con questo prompt, Codex deve riuscire a capire:

- dove si trova;
- quale bundle deve eseguire;
- quali documenti leggere;
- quali file puo' modificare;
- cosa deve validare;
- quando fermarsi;
- come lasciare un handoff pulito.
