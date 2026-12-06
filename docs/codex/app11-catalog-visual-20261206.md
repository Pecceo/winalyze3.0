# APP-11 — correzione catalogo e grafica, 6 dicembre 2026

## Direttiva corrente

Dopo lo smoke reale l'utente ha respinto la grafica precedente, richiesto fedeltà a
M01/M02 e revocato il gate di certificazione delle categorie. La schermata corrente
espone tutte le 20 categorie Squadre e 28 Giocatori del nuovo catalogo, comprese
xG/xA e duelli aerei. Un dato assente resta assente; non viene sostituito con zero.
Le vecchie implementazioni snapshot rimangono nel repository ma non governano
l'accesso a questo catalogo. Non sono state modificate migrazioni o servizi remoti.

## Implementazione

- `StatisticsScreen` monta `StatisticsExplorer` e `useStatisticsExplorer`.
- `statisticsCatalog.ts` contiene inventario, gruppo, campo, misure e denominatori.
- `statisticsDataset.ts` legge esclusivamente la lega e la stagione richieste con
  gli stessi permessi pubblici dell'app. Usa fixture e statistiche per gara per le
  squadre; aggregati storici per squadra per i giocatori. Solo i voti dei giocatori
  trasferiti richiedono una lettura mirata aggiuntiva per evitare medie di medie.
- Totali dai contatori; medie su presenze/osservazioni pertinenti; per90 dai minuti;
  percentuali dai successi e tentativi cumulativi. Nessuna moltiplicazione di medie
  arrotondate per inventare totali. Le categorie percentuali e rating non hanno
  controlli Totale/per90. I minuti non hanno per90.
- Ricerca dopo il ranking globale, parità con competition rank, progressione di
  30 righe, club storico e ruolo prima del ranking, venue solo Squadre.
- La policy 3/20 per medie gol resta applicata al ranking. Le squadre sotto soglia
  sono visibili con campione e senza posizione competitiva.
- Aggiornamento candidato distinto dalla vista corrente; confronto di tutti i
  contenuti; applicazione soltanto su comando. Errore mantiene i dati precedenti
  nello stesso contesto. Risposte di contesti precedenti vengono scartate.
- Ranking, podio e dettaglio derivano dallo stesso dataset in memoria. Le letture
  su più pagine non costituiscono uno snapshot transazionale PostgreSQL.
- Dettaglio squadra con gare effettive e navigazione esistente; dettaglio giocatore
  con contributi per club. Esplora giocatori solo per equivalenti, sede Tutte,
  filtro sul club storico, azione esplicita di ritorno alla squadra.

## Prove

- `npm run module:verify -- leagues-statistics`: 24 suite, 177 test PASS.
- Verifica anon Production del servizio reale, Serie A, stagione 27895: 136 gare
  finali, 272 contributi squadra; 518 stints e 512 giocatori distinti.
- 19 categorie squadra restituiscono 20 partecipanti; xG squadra non ha valori
  osservati, resta cliccabile con empty reale. 28 categorie giocatori hanno dati:
  popolazioni tra 418 e 512 secondo denominatore/valore disponibile. Gli zeri
  xG/xA sono esposti come ricevuti, senza certificarli come osservazioni reali.
- Ultima acquisizione su questa rete: circa 1,60 s Squadre e 1,78 s Giocatori,
  rispettivamente 253.275 e 431.477 byte di dataset normalizzato. Questi byte
  non sono una misura del traffico HTTP compresso.
- Preview del componente React Native Web reale, con dataset Production,
  osservata a 393x852 e 320x740: catalogo, podio con parità, lista, dettaglio
  Inter e passaggio ai 24 giocatori del club. Font e icone caricati.
- La preview del contenuto non include il contenitore header lega condiviso e
  non certifica la resa su iPhone. Nuovo smoke reale richiesto dopo la nuova OTA.

## Revisione visiva

Il difetto dominante precedente, rilevato dall'utente, era la distanza dai mockup.
Non viene attribuito un punteggio visivo al vecchio codice senza un render attuale.
Il nuovo render riprende fondo navy, switch verde, gruppi con icone e colori,
bordature sobrie, podio oro/argento/bronzo con primo centrale e tabella compatta.
Parità numerose usano nomi consultabili all'interno di una scheda ad altezza
contenuta; non vengono inventate posizioni mancanti. I numeri dei mockup non sono
stati copiati come dati applicativi.

Valutazione qualitativa del solo contenuto renderizzato (0–10, non accettazione
utente): concetto 8; distintività 7; composizione 7; tipografia 7; colore 8;
ritmo 7; dettaglio 7; coerenza 8; usabilità/accessibilità 7; assenza di aspetto
generico 8. Complessivo circa 7,4. Restano da giudicare resa nativa, testo
ingrandito e l'accettazione dell'utente dopo l'OTA.

## Limiti

- Dati del provider esposti senza gate di certificazione per espressa decisione
  dell'utente. Disponibilità non equivale a verifica indipendente della fonte.
- Nessuna modifica alle sorgenti, RLS, workflow o snapshot remoti.
- Le letture pubbliche testate su Serie A non dimostrano copertura universale.
- CI GitHub, merge, SHA e OTA vanno verificati sulla revisione finale; il presente
  rapporto registra le prove locali e non anticipa esiti di distribuzione.
