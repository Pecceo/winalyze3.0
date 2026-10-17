# WinAlyze — Backlog residuo del mega-smoke

Questo documento raccoglie esclusivamente i problemi iniziali che, sulla base del repository e delle evidenze disponibili, non risultano ancora chiusi.

La famiglia **Compare è esclusa intenzionalmente**: viene considerata completata fuori da questa chat e non deve essere riaperta usando questo documento.

## Regole operative

- Una voce è chiusa solo con root cause verificata, test/regression e validazione proporzionata.
- Non usare hardcode sullo smoke case.
- Non correggere il sintomo senza ricostruire il flusso completo.
- Se manca un dato provider, database o device, restituire `BLOCKED` indicando l'evidenza precisa.
- Una wave deve modificare solo il proprio scope.
- Prima di ogni wave controllare `git status`; dopo ogni wave eseguire i test pertinenti e aggiornare il ledger.
- Non eseguire deploy, rebuild o backfill production senza un gate separato.

## Stato residuo

| ID     | Problema                                                               | Severità | Stato noto  | Evidenza/blocco attuale                                                                                                                                                                |
| ------ | ---------------------------------------------------------------------- | -------: | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AND-01 | Loghi sportivi assenti nelle build release iOS/Android                 |       P2 | BLOCKED     | Root cause verificata: la policy `SafeImage` blocca in release le immagini SportMonks e le altre sorgenti remote non approvate. Servono diritti verificabili oppure asset first-party. |
| LMD-01 | Kickoff provvisorio mostrato come orario reale invece di “Da definire” |       P1 | BLOCKED     | SportMonks distingue `TBA` da `NS`, ma il database non contiene alcun `TBA`: il mapper n8n esterno deve preservare lo stato provider. Non usare `00:00 => TBD`.                        |
| LTM-01 | Scroll percepito lento in League Teams                                 |       P2 | QA_REQUIRED | Query e cardinalità non indicano un collo dati; restano hotspot plausibili nel doppio carosello, da confermare con profiling release-like su Android.                                  |
| TRO-01 | Coach non sempre corretto in Team Roster                               |       P1 | BLOCKED     | Il caso Milan corrente/storico è corretto nella RPC season-aware, ma 67 squadre hanno più coach distinti `active=true`: serve riconciliazione ingest e verifica trasversale.           |
| PST-01 | G. Ramos: dribbling tentati/riusciti incoerenti                        |       P0 | BLOCKED     | Il raw DB contiene già `0` tentati / `1` riuscito; aggregate e UI mantengono i campi distinti. Servono payload provider e mapping n8n per classificare il difetto a monte.             |
| MCF-01 | Coach errato in Match Completed/Formations                             |       P1 | BLOCKED     | Root cause verificata: la query usa soltanto `team_id`, ignora data/fixture e può scegliere relazioni active stale. Serve un read model fixture-date-aware.                            |
| HSE-03 | Performance Search su Android reale                                    |       P2 | QA_REQUIRED | Correttezza, debounce e race sono verificati; manca profiling su device/release build.                                                                                                 |

### Già chiusi e non da riaprire in questo documento

Auth Display name, gate a 3 partite, fixture final-status, Synopsis/Position Ratings, Team Ideal Formation, Search correctness, H2H metrics, Player UX, League/Team UX, Match UI, WinAI, Analysis historical orientation, Analysis statistica Team U/O e Player Form counter copy risultano chiusi o verificati nei wave/audit riportati nel ledger.

## Ordine raccomandato delle prossime attività

### Wave R0 — Decisione diritti media: loghi

La causa non è specifica di Android o iOS. `src/shared/components/SafeImage.tsx` applica in ogni build release la policy di `src/shared/media/rightsSafeRemoteMedia.ts`: i media SportMonks su `cdn.sportmonks.com` vengono sostituiti da un placeholder neutro.

La policy è intenzionale. Le condizioni SportMonks assegnano all'app la responsabilità di dimostrare i diritti sui loghi e sulle foto: <https://www.sportmonks.com/terms-of-service/>.

SportMonks lo ha inoltre confermato direttamente via email il 2026-10-11: l'abbonamento API consente l'accesso ai dati, ma non trasferisce né include i diritti sui loghi e sulle foto. Attribuire il proprietario non sostituisce una licenza. Anche la proposta di creare una “variazione” non va trattata come un'autorizzazione generale: un simbolo riconoscibilmente derivato dallo stemma ufficiale può continuare a creare problemi di copyright o marchio.

Per chiudere la voce serve una delle seguenti evidenze:

1. licenza o permesso scritto che copra i loghi/foto mostrati da WinAlyze;
2. asset alternativi creati o concessi a WinAlyze e serviti da un host controllato;
3. decisione prodotto di mantenere placeholder/identificatori testuali first-party senza mostrare i marchi ufficiali.

Percorso scalabile raccomandato, senza contattare singolarmente oltre 600 club:

1. mantenere subito placeholder, sigle, colori e simboli geometrici originali creati per WinAlyze;
2. cercare eventuali licenze centralizzate per lega/federazione/competizione, iniziando soltanto dai campionati prioritari;
3. attivare gli stemmi ufficiali competizione per competizione e solo dopo aver archiviato la prova della licenza applicabile;
4. mantenere disabilitate le foto finché non esiste una catena di diritti altrettanto verificabile.

La scelta di mostrare comunque gli stemmi senza prova dei diritti sarebbe una consapevole accettazione del rischio legale e commerciale, non una soluzione tecnica o una chiusura conforme di `AND-01`. Non basare questa scelta sulla sola attribuzione o su un generico richiamo al “fair use”.

Non aggiungere `cdn.sportmonks.com` all'allowlist e non copiare gli asset su `winalyze.it` senza prova dei diritti: cambiare host non cambia la titolarità del contenuto.

Regression obbligatorie dopo una decisione lecita:

- sviluppo e release applicano lo stesso contratto esplicito per le sorgenti approvate;
- iOS e Android mostrano gli asset autorizzati;
- una sorgente non autorizzata continua a produrre il placeholder;
- nessun import diretto di `expo-image`, `SvgUri` o `react-native Image` bypassa `SafeImage`.

### Wave R1 — Data provenance: coach

Unificare l'audit di `TRO-01` e `MCF-01`, mantenendo però due read path distinti:

1. Team Roster: coach valido per stagione/data corrente.
2. Match Completed/Formations: coach valido alla data della fixture.

Gerarchia da verificare:

1. coach fixture-specific del provider;
2. tenure contenente la data della fixture;
3. relazione team-season;
4. fallback current-only, solo se semanticamente accettabile.

Regression obbligatorie:

- Torino–Milan, prima giornata 2026/27: Milan → Ruben Amorim;
- almeno una fixture di stagione precedente con coach storico diverso;
- Team Roster corrente non deve essere sostituito dal coach storico;
- Match Completed non deve usare il coach corrente quando la fixture ha un tenure storico valido.

Gate: senza evidenza temporale/provider, mantenere `BLOCKED`.

Evidenza raccolta il 2026-10-11 in transazioni production read-only (`transaction_read_only=on`):

- la fixture Torino–Milan `19713610` è del 2026-08-23; gli intervalli di `team_coaches` indicano Ignazio Abate per il Torino e Ruben Amorim per il Milan;
- il servizio Match Completed `getTeamCoach(teamId)` non riceve fixture o data e ordina soltanto per `active desc, start desc`; sul dataset corrente seleziona invece Marco Baroni e Massimiliano Allegri, entrambi su righe stale con `start=null`;
- la query key del coach contiene soltanto `team_id`, quindi non può distinguere due fixture storiche della stessa squadra;
- una selezione read-only per intervallo restituisce correttamente Amorim/Abate per il 2026-08-23, Allegri/D'Aversa per il 2026-03-21 e Fonseca/Vanoli per il 2024-08-17;
- `get_team_roster` è già season-aware e restituisce Amorim per il Milan 2026/27 e Allegri per il 2025/26;
- `team_coaches` contiene tuttavia 99 squadre con più righe `active=true`; per 67 squadre le righe appartengono a più allenatori distinti. Milan e Torino hanno entrambi una relazione corrente corretta e una relazione active stale;
- il workflow che importa e riconcilia coach/tenure è esterno (n8n) e non è versionato nel repository.

Contratto necessario:

1. l'ingest deve riconciliare lo snapshot senza eliminare la storia, disattivando le relazioni non più correnti e preservando `start`/`end`;
2. Match Completed deve risolvere il coach alla data della fixture, preferendo un intervallo completo che contiene quella data;
3. l'API/RPC deve ricevere `fixture_id` oppure `team_id + fixture_date`; la cache key client deve includere la fixture;
4. Team Roster deve continuare a usare la stagione selezionata, non il coach della singola fixture.

La root cause di `MCF-01` è verificata; `TRO-01` resta aperto per la contaminazione globale del dato, non per il caso Milan già verificato. Nessuna correzione o bonifica production è autorizzata da questo audit.

### Wave R2 — Data provenance: dribbling

Ricostruire:

`provider payload → ingest/mapping → player_stats_match → aggregate → getPlayerStats → UI`

Per G. Ramos salvare separatamente:

- valore DB dei dribbling tentati;
- valore DB dei dribbling riusciti;
- colonne Sportmonks/schema utilizzate;
- trasformazioni e aggregazioni;
- valore finale mostrato.

Classificare la causa come `PROVIDER DATA`, `INGEST/MAPPING`, `AGGREGATION`, `UI` o `UNKNOWN`.

Non applicare la regola `successful <= attempts` senza avere prima confermato la semantica del provider.

Evidenza raccolta il 2026-10-11:

- Gonçalo Ramos (`player_id=23278610`) ha nella fixture `19713610` i valori raw `dribble_attempts=0` e `successful_dribbles=1`; esiste anche un caso storico con la stessa combinazione;
- non risultano righe duplicate per coppia giocatore/fixture nel caso esaminato;
- per la stagione corrente osservata, le somme raw sono `6` tentati e `2` riusciti, coerenti con i totali e le medie di `player_general_stats` e con il read model per-90;
- `_player_stats_scope_raw`, `recompute_player_aggregates_for_player_team` e `getPlayerStats` mantengono separati `dribble_attempts` e `successful_dribbles`;
- il catalogo UI associa rispettivamente i due campi a “Dribbling tentati” e “Dribbling riusciti”;
- l'ingest locale inserisce i campi ricevuti senza scambiarli, ma il workflow n8n che costruisce il payload non è versionato nel repository.

La causa non è nell'aggregazione né nella UI: l'incoerenza è già presente nel raw DB. Il confine residuo è `provider payload ↔ mapping n8n`; senza il payload originale non è ancora possibile scegliere tra `PROVIDER DATA` e `INGEST/MAPPING`.

Gate: se il payload originale o la semantica non sono disponibili, report `BLOCKED`, nessun workaround.

### Wave R3 — Kickoff semantic availability

Audit completo:

`provider payload → normalizzazione → fixtures → query → formatter Matchday → UI`

Verificare quali campi oltre a `fixtures.date/status` sono conservati. Il contratto deve distinguere:

- kickoff reale alle 00:00;
- kickoff non ancora definito;
- kickoff provvisorio, se il provider lo distingue.

Evidenza raccolta il 2026-10-11:

- la documentazione SportMonks definisce lo stato fixture `TBA` (`To Be Announced`) per data/orario non confermati;
- `public.fixtures.status`, `upsert_fixtures_batch`, `sync_fixture_complete` e `get_league_matchday` possono già trasportare uno stato testuale senza una nuova colonna;
- l'osservazione production è stata eseguita in una transazione con `transaction_read_only=on`;
- tra le fixture future erano presenti 6.062 `NS`, 3 `POST` e 0 `TBA`; 19 fixture future cadevano esattamente alle 00:00 locali;
- nell'intera tabella non risultava alcun `TBA` storico;
- il mapper provider che chiama le RPC è un workflow n8n esterno e non è versionato in questo repository.

Root cause localizzata al confine provider/ingest: la semantica `TBA` non raggiunge il database. Prossimo gate: acquisire il mapping n8n e una fixture provider `TBA`, preservare il relativo stato nella RPC e solo dopo aggiungere la label UI “Da definire” con regression end-to-end.

Finché questo gate non è disponibile, mantenere `BLOCKED`: non introdurre euristiche basate su mezzanotte, paese, campionato o distanza temporale.

### Wave R4 — Performance e device QA

Questa wave richiede un ambiente reale:

- build Android release o equivalente;
- device fisico;
- logcat/profiling;
- misure separate RPC, client e rendering.

Scope:

- Search performance reale;
- League Teams scroll.

Evidenza League Teams raccolta il 2026-10-11:

- una query production read-only (`transaction_read_only=on`) su 110 coppie lega/stagione mostra una mediana di 18 squadre, p95 `28,55` e massimo 30; nessuna lista supera 40 elementi;
- il fetch squadre ha cache di 24 ore, deduplica e ordinamento; la composizione con standings è memoizzata. Non emerge un collo dati coerente con jank durante lo scroll;
- il componente usa due `FlatList` sincronizzate che renderizzano due volte il logo della stessa squadra (hero e miniatura);
- il cambio di indice aggiorna gli stili attivi di entrambe le liste e ricrea `source={{ uri }}`, riducendo l'efficacia della memoizzazione di `SafeImage`;
- lo stesso gesto viene gestito sia in `onScrollEndDrag` sia in `onMomentumScrollEnd`, con possibili sincronizzazioni/`scrollToIndex` ripetute;
- la telemetria esistente misura soltanto l'apertura della schermata, non frame persi o fluidità; la vecchia baseline `0ms` era già cached e non dimostra la qualità dello scroll;
- React Doctor 0.9.17 segnala complessità/componente grande e una key basata sull'indice, ma nessuna di queste segnalazioni costituisce da sola prova della causa prestazionale;
- i 6 test suite del modulo (23 test) passano; provano il comportamento, non FPS o jank;
- l'emulatore configurato non è rimasto disponibile dopo il boot, quindi non è stata prodotta alcuna misura runtime valida.

Conclusione: root cause prestazionale non ancora verificata e nessuna ottimizzazione autorizzata “a sensazione”. Il prossimo gate è una sessione ripetibile (almeno 3 run warm e 3 cold) su build release-like, annotando frame/jank durante hero swipe e strip miniature. Poiché oggi la release sostituisce i loghi SportMonks con placeholder, la prova va ripetuta dopo l'eventuale decisione lecita sugli asset.

Non dichiarare risolto un problema device sulla sola base dell'emulatore.

## Template prompt per Codex

Usare un prompt separato per ogni wave. Esempio per il coach:

```text
Esegui una wave read-only sul problema coach.
Non modificare codice finché non hai ricostruito il call graph e la provenienza temporale.
Analizza separatamente Team Roster e Match Completed/Formations.
Per Torino–Milan 2026/27 ricostruisci fixture id/data/season, coach fixture-specific, team_coaches, intervalli e query corrente.
Verifica anche una stagione storica precedente.
Non usare hardcode e non usare il coach current-only come prova storica.
Se manca un record provider/tenure, restituisci BLOCKED con query/evidenza necessaria.
Se la root cause è verificata, proponi una modifica minima e i regression test, ma fermati prima di implementare se lo scope non è stato autorizzato.
```

Esempio per dribbling:

```text
Audit read-only del caso G. Ramos.
Segui provider payload → ingest/mapping → DB → aggregate → getPlayerStats → UI.
Mostra tentati e riusciti a ogni livello e identifica la colonna sorgente.
Non assumere la relazione tra i due valori e non correggere formule.
Classifica la causa: PROVIDER DATA, INGEST/MAPPING, AGGREGATION, UI o UNKNOWN.
Fermati con BLOCKED se manca il payload o la semantica provider.
```

## Definition of Done del backlog residuo

Il blocco residuo è chiuso quando:

- coach Roster e coach fixture-aware sono verificati con casi corrente e storico;
- kickoff distingue semanticamente i tre stati oppure il limite dati è stato risolto con evidenza approvata;
- dribbling ha una causa dimostrata e una regression generalizzabile;
- i loghi usano esclusivamente asset con diritti verificati oppure una soluzione first-party approvata, validata su build release iOS e Android;
- Search performance e League Teams scroll hanno misure su ambiente reale;
- ogni voce ha stato aggiornato nel remediation ledger;
- nessun blocker critico è stato nascosto come `VERIFIED`;
- una build reale contiene i commit e uno smoke post-build è stato eseguito.

## Nota sullo scope

Questo documento non contiene attività Compare. Anche se una futura scansione del ledger dovesse mostrare riferimenti storici a Compare, non riaprire quella famiglia senza una richiesta esplicita separata.
