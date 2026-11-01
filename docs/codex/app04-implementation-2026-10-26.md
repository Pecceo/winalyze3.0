# APP-04 v2 — implementazione della preparazione Duello

Data: 26 ottobre 2026. Fonti: dossier, handoff e due mockup in `provvisoria/app04/`; autorizzazione esplicita di implementazione nella chat corrente.

## Perimetro

La tab Duello ora usa una pagina di preparazione con due slot indipendenti. Il wizard precedente non è più montato dall'entry screen. Rimangono invariati le route, MatchProvider, DuelsAdhoc, Pre-Match, Confronta/Analisi e i servizi statistici. Nessuna modifica al database, migrazione, RLS, workflow, produzione o pubblicazione.

`Avvia Duello` verifica nuovamente i due riferimenti e produce un `PreparedDuel` con `kind: free-duel`, timestamp, orientamento, identità, lega, stagione e provenienza della validazione per ciascun lato. Non contiene fixture sintetiche. Senza adattatore downstream mostra esplicitamente che l'apertura del confronto non è ancora disponibile. Il contratto e il recupero da errore dell'adattatore sono testati; il routing futuro rimane fuori scope.

## Gate iniziali e dati reali

- **G-01:** checkout `codex/app18-header`, HEAD `648b4e69ebaf47566aa56f58af205d56452810ea`, upstream omonimo. Già presenti quattro file modificati in match/header e la rimozione di `android/app/src/main/assets/modules.json`; kit e `provvisoria/` non tracciati. Questi file non sono parte dell'intervento APP-04. Nessun commit, push o cambio branch.
- **G-02/G-08:** ispezionati entry screen, wizard, hook, query, resolver esistente, ad hoc downstream, header, background e tabbar. La nuova pagina usa un servizio APP-04 dedicato per non cambiare il resolver legacy consumato da altri flussi.
- **G-03:** SELECT su schema e dati reali di leagues/seasons/league_teams/teams/countries; lettura ripetuta mediante chiave pubblica dell'app. 30 campionati nazionali, 544 appartenenze ai riferimenti di stagione, 29 leghe e 526 squadre ammissibili alla verifica del 26/10/2026.
- **G-03, lega 600:** `leagues.current_season_id=25682` punta al 2025/26, terminato il 17/05/2026; esiste anche la stagione 28203 (2026/27). Entrambe risultano `current=true`. Le 18 appartenenze al riferimento scaduto sono escluse con motivo; nessun riallineamento automatico o correzione DB.
- **G-03, turnover:** differenza fra stagione precedente e referenziata della Premier League: entrate Coventry City, Hull City, Ipswich Town; uscite Burnley, West Ham United, Wolverhampton Wanderers. Il catalogo usa league_teams della stagione verificata, non teams.league_id né stagioni storiche.
- **G-04:** preferiti esistenti sono campionati, conservati nel sistema locale Home/AsyncStorage. Riutilizzato il relativo hook; nessuno storico persistente della coppia. Ricomincia non cambia i preferiti.
- **G-05:** osservati status reali `NS`, `1st`, `FT`, `POST` nella finestra -2/+7 giorni. Il resolver APP-04 usa la classificazione condivisa degli status, priorità live, entrambi gli orientamenti, lega e stagione esatte. Errori/timeout restano assenza di evidenza opzionale e non impediscono il Duello libero.
- **G-06:** paginazione ordinata da 200 righe; letto l'intero catalogo di 544 appartenenze. Ricerca esplicita anche su teams, con wildcard letterali, paginazione e ranking esatto/prefisso/sottostringa/identità. Ricerca pubblica Arsenal verificata: Arsenal più quattro altre identità, senza considerarle automaticamente ammissibili. Gli indici league_teams includono `(league_id,season_id,team_id)` e lookup per team; nessun indice o RPC aggiunti.
- **G-07:** store esclusivamente runtime, sottoscrizione React, versioni indipendenti per lato, invalidazione della coppia, blocco doppio invio, AbortSignal per letture e timeout di otto secondi per verifica/fixture. Riferimenti ricontrollati al focus e al ritorno dell'app in primo piano.

## Matrice delle decisioni

| Decisioni        | Realizzazione / limite                                                                                                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-01, D-19, D-24 | Pagina unica, Casa/VS/Trasferta, slot vuoti e invito contestuale; nessuna apertura automatica del secondo sheet.                                                                                      |
| D-02, D-20, D-28 | Riferimento lega, stagione corrente unica e date, appartenenza esatta; verifica indipendente, invalidità distinta da rete; selezione già ammessa mantenuta visibile quando decade.                    |
| D-03, D-04, D-21 | Percorso libero primario, fixture secondaria solo verificata, live prima di futura, orientamento reale. Apertura fixture esclusa e dichiarata indisponibile.                                          |
| D-05, D-06       | Sheet adattivo, espansione esplicita e su focus ricerca, filtri Tutti/Preferiti/Campionati.                                                                                                           |
| D-07, D-08       | Preferiti e sette leghe prioritarie deduplicate; tutte le leghe accessibili; ranking deterministico sul risultato completo.                                                                           |
| D-09             | Team ID opposto visibile ma disabilitato; secondo controllo nello store anche per richieste concorrenti.                                                                                              |
| D-10, D-11, D-17 | Sostituzione per lato, rimozione indipendente, inversione con contesti sportivi, reset; derivati invalidati.                                                                                          |
| D-12, D-22       | CTA esplicita, snapshot con due riferimenti verificati, doppio tap protetto, recupero senza perdita della coppia. Integrazione downstream assente e dichiarata.                                       |
| D-13–D-16        | Requisiti trasferiti al contratto downstream; statistiche, comparabilità, denominatori, forma recente e N non implementati in APP-04.                                                                 |
| D-18             | Coppia in memoria di processo; verifiche al focus/foreground; nuovo processo riparte vuoto.                                                                                                           |
| D-23             | Esclusi soltanto in ricerca esplicita. Stagione scaduta motivata; semplici righe teams senza prova di appartenenza etichettate non verificabili. Errori di lettura non diventano esclusione sportiva. |
| D-25, D-26, D-27 | Apertura/chiusura non distruttiva; filtro per lato conservato e testo azzerato; contesto non più valido torna al landing; Ricomincia azzera coppia, filtri e derivati.                                |

## Verifiche e limiti

- `npm run module:verify -- homepage-duels`: lint, typecheck e 66 test in 15 suite superati. Include test preesistenti ad hoc e nuovi test per sessione, query, ranking, stagioni, fixture, sheet e contratto. Verificati anche formattazione Prettier e `git diff --check`.
- Smoke con chiave pubblica: catalogo intero, validazione Arsenal, ricerca esplicita con esclusi e resolver opzionale su Chelsea–Manchester United, fixture reale 19722120, `NS`, 31/10/2026 12:30 UTC, lega 8 / stagione 28083. Solo SELECT.
- Traduzioni: 48 stringhe nuove in sei lingue (it/en/de/es/fr/pt).
- Grafica: riusati HomeHeader, HomeBackground e tabbar esistenti; asset stadio originale, loghi reali tramite SafeImage, contrasto dark/light, testo senza troncamento intenzionale, azioni accessibili. Il mockup è riferimento di composizione; asset illustrativi non copiati.
- QA-01–QA-15: copertura automatizzata funzionale, con limiti dei test di componente. QA-16 (iPhone fisico, Dynamic Type e VoiceOver) non certificata. QA-17 sospesa e fuori scope. Nessuna attestazione TestFlight, CI remota o equivalenza pixel per pixel senza confronto renderizzato.
- Anteprima isolata locale in `.tmp/app04-preview/`, con componenti di produzione e navigatore di test. Configurazione Metro temporanea usata per limitare la scansione del checkout dopo errore EMFILE; configurazione del progetto non modificata.
- Verifica visuale effettivamente eseguita sui componenti React Native Web: stato vuoto e Milan–Arsenal a 393×852, sheet con ricerca reale ed esclusi, inversione, ritorno Oggi → Duello con coppia conservata e riverifica, scorrimento/accesso alla CTA a 320×568, feedback senza routing e stato vuoto in tema chiaro. Rifiniti allineamento dei loghi, comandi per lato e altezza degli slot dopo il primo rendering. Non è una certificazione iOS nativa né equivalenza pixel per pixel del mockup illustrativo.
- Screenshot locali: `C:/Users/rikip/.codex/visualizations/2026/10/26/01a1790d-4b3e-7b91-a16f-f5bd50caf83f/app04/` (`empty-393.png`, `prepared-393.png`, `prepared-small-320.png`, `empty-light-393.png`).

## File principali

- `src/modules/homepage/duels/screens/DuelsTeamsScreen.tsx`
- `src/modules/homepage/duels/screens/preparationStyles.ts`
- `src/modules/homepage/duels/components/DuelTeamSlot.tsx`
- `src/modules/homepage/duels/components/DuelTeamPicker.tsx`
- `src/modules/homepage/duels/hooks/useDuelPreparation.ts`
- `src/modules/homepage/duels/services/preparation.ts`
- Test APP-04 e sei risorse di traduzione nello stesso modulo.
