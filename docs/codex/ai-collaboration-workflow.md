# Workflow di collaborazione ChatGPT ↔ Codex

Questa guida descrive un modo ripetibile per usare ChatGPT nel browser come partner di prodotto/debugging e Codex come agente che ispeziona, modifica e verifica il repository.

## Ruoli consigliati

### ChatGPT nel browser

Usalo per:

- chiarire l'obiettivo e i requisiti;
- trasformare osservazioni di prodotto in criteri verificabili;
- discutere priorità, trade-off e scope;
- revisionare report e risultati di Codex;
- decidere se una wave è accettata.

### Codex

Usalo per:

- leggere il codice reale e la configurazione;
- ricostruire i flussi dati;
- implementare modifiche delimitate;
- eseguire test, typecheck, lint e verifiche database locali;
- produrre evidenza riproducibile e commit atomici.

La separazione non è obbligatoria, ma evita che una proposta teorica venga scambiata per comportamento realmente presente nel repository.

## Flusso base “ping-pong”

1. In ChatGPT descrivi il problema con contesto, esempio reale e risultato atteso.
2. Chiedi un prompt operativo per Codex, con scope, vincoli, test e criterio di completamento.
3. Incolla il prompt in Codex.
4. Codex esegue audit o implementazione e restituisce evidenze, file, test, rischi e stato.
5. Riporta in ChatGPT il risultato di Codex, preferibilmente integralmente o come report strutturato.
6. ChatGPT verifica se la conclusione è sufficiente, corregge eventuali assunzioni e prepara il prossimo prompt.
7. Ripeti finché il criterio di completamento è raggiunto.

Per ridurre gli errori, ogni passaggio dovrebbe contenere sempre:

- obiettivo della wave;
- scope incluso ed escluso;
- root cause verificata oppure ipotesi da verificare;
- file/moduli/query coinvolti;
- test obbligatori;
- risultato ammesso (`PASS` o `BLOCKED`);
- richiesta esplicita di fermarsi a fine wave.

## Formato di handoff consigliato

Usa questo modello quando trasferisci informazioni tra le due interfacce:

```text
PROJECT: <nome>
WAVE: <identificativo>
OBJECTIVE: <risultato concreto>

SCOPE:
- incluso: ...
- escluso: ...

KNOWN EVIDENCE:
- ...

INVARIANTS:
- ...

REQUIRED VALIDATION:
- test: ...
- typecheck/lint: ...
- database/device/deploy: ...

STOP CONDITIONS:
- fermati se manca ...

OUTPUT:
- file modificati
- test e risultati
- rischi residui
- commit, solo se autorizzato
- <WAVE>_RESULT=PASS|BLOCKED
```

## Miglioramento pratico: una sola fonte di verità

Il ping-pong funziona, ma copiare intere risposte aumenta il rischio di:

- perdere un requisito;
- riportare uno stato vecchio;
- confondere una proposta con una verifica;
- dimenticare file o blocker.

Per progetti lunghi conviene mantenere nel repository:

- `docs/codex/remediation-ledger.md` per lo stato di ogni problema;
- un brief iniziale con obiettivi e non-obiettivi;
- un report per ogni wave;
- un runbook di validazione/deploy;
- commit piccoli e atomici.

ChatGPT dovrebbe usare il ledger come indice di lavoro, mentre Codex deve verificare sempre lo stato reale del repository prima di agire. Il ledger non sostituisce il codice, i test o lo schema corrente.

## Prompt migliori per Codex

Un prompt efficace non dice soltanto “correggi questo bug”. Specifica:

```text
Prima fai un audit read-only.
Non modificare codice finché la root cause non è dimostrata.
Segui il flusso completo: sorgente → query → trasformazione → business logic → UI.
Non usare hardcode sullo smoke case.
Aggiungi regression test generalizzabili.
Non toccare le aree escluse.
Se una verifica è impossibile, restituisci BLOCKED indicando l'evidenza mancante.
```

Per una wave di implementazione aggiungi anche il contratto esatto, i boundary case e la regola di commit.

## Codex può fare tutto da solo?

Sì, spesso il progetto può essere gestito interamente in Codex: analisi, implementazione, test, commit e report. È normalmente il percorso più affidabile quando il lavoro dipende dal repository.

ChatGPT nel browser può restare utile come revisore di requisiti o decisioni di prodotto, ma non è necessario per ogni iterazione.

## Codex e ChatGPT browser possono parlarsi direttamente?

Non esiste, come comportamento generale garantito, un canale nativo persistente che faccia dialogare automaticamente la conversazione ChatGPT nel browser con il thread Codex, mantenendo contesto, autorizzazioni e stato Git senza intermediario.

È possibile automatizzare parti del flusso con strumenti di controllo browser, ma non è una buona base predefinita per un progetto serio: può introdurre sessioni scadute, tab sbagliate, risposte troncate, race condition, permessi non equivalenti e perdita di tracciabilità. Inoltre non elimina il problema della fonte di verità.

La soluzione più vicina all'automazione completa è:

1. definire un brief e un ledger nel repository;
2. usare Codex come orchestratore principale;
3. creare task separati o fork per audit indipendenti quando servono;
4. usare ChatGPT browser solo per decisioni che richiedono confronto umano o revisione;
5. registrare ogni decisione nel ledger o nel report della wave.

In questo modello l'utente non deve fare ping-pong a ogni comando: interviene solo per approvare cambiamenti ad alto rischio, risolvere ambiguità di prodotto o accettare una wave.

## Regole di sicurezza

- Nessun deploy o modifica production implicita.
- Nessun uso di credenziali copiate nelle conversazioni.
- Database locale/staging prima di production.
- Una wave alla volta.
- Un commit atomico per wave, solo dopo i gate.
- `BLOCKED` è un risultato valido: non va trasformato in `PASS` per avanzare.
- Dopo ogni wave: `git status`, test rilevanti e aggiornamento ledger.

## Processo raccomandato per un nuovo progetto

### Fase 1 — Discovery

ChatGPT aiuta a chiarire obiettivo, utenti, esempi e criteri di successo. Codex produce una mappa del repository e segnala ciò che è verificabile o manca.

### Fase 2 — Triage

Codex crea una matrice con categoria, severità, root cause, dipendenze, test e stato. ChatGPT verifica priorità e accetta l'ordine delle wave.

### Fase 3 — Wave

Ogni wave ha uno scope piccolo, un contratto, test obbligatori e una condizione di stop. Codex implementa e verifica; ChatGPT revisiona il report.

### Fase 4 — Release readiness

Si distinguono chiaramente:

- fix verificato nel repository;
- fix presente nella build;
- migration applicata;
- QA su device reale;
- smoke post-deploy.

Il progetto è completo solo quando tutte le condizioni richieste dal prodotto e dal rilascio sono chiuse o accettate esplicitamente.

## Sintesi

Il metodo attuale è valido per decisioni condivise, ma può essere alleggerito. La raccomandazione è usare Codex come esecutore e memoria operativa del progetto, ChatGPT come partner di discovery/review, e il repository come ponte persistente tra i due. L'automazione totale browser-to-Codex è possibile solo come integrazione ad hoc e non dovrebbe essere considerata una garanzia di affidabilità.
