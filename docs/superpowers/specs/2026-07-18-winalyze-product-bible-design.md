# WinAlyze Product Bible — Design Specification

**Data:** 18 luglio 2026

**Stato:** approvato per la pianificazione

**Baseline repository:** branch `codex/release-publication-prep`, commit applicativo `d35658e`

**Lingua principale:** italiano

## 1. Obiettivo

Creare la documentazione di riferimento completa di WinAlyze: un solo contenuto editoriale, pubblicato in Markdown e DOCX, che permetta di capire cosa sia l'app, cosa possa fare un utente, come cambino comportamento e disponibilità tra piattaforme, ambienti e build, e quali componenti tecniche sostengano ogni funzione.

Il documento deve separare rigorosamente ciò che è disponibile oggi da ciò che è condizionale, nascosto, futuro o soltanto storico. Non deve trasformare piani, blueprint, traduzioni non utilizzate o codice non raggiungibile in funzionalità dichiarate come disponibili.

## 2. Risultati attesi

Il lavoro è riuscito quando:

1. ogni route e ogni modulo funzionale raggiungibile del repository corrente è rappresentato;
2. ogni funzione descrive scopo, accesso, prerequisiti, azioni, dati mostrati, interazioni, stati e limiti;
3. Android, iOS, web e i profili development, staging, E2E e production sono distinti;
4. tutte le build distribuite registrate nella documentazione di release sono ricostruite con versione, build number, piattaforma, data, commit e cambiamenti verificabili;
5. le funzioni nascoste, disabilitate, condizionali, ritirate e pianificate sono raccolte senza essere confuse con il runtime attivo;
6. architettura, flussi dati, autenticazione, cache, localizzazione, tema, accessibilità, osservabilità, sicurezza e rilascio sono spiegati a un livello utile anche al team tecnico;
7. ogni affermazione importante è riconducibile a una fonte autorevole del repository;
8. Markdown e DOCX contengono lo stesso significato e superano i rispettivi controlli strutturali e visivi;
9. il documento non contiene segreti, chiavi, credenziali, dati personali, collegamenti temporanei ad artefatti privati o affermazioni legali inventate;
10. non rimangono placeholder, contraddizioni note o sezioni dichiarate complete ma non verificate.

## 3. Artefatti finali

- `docs/product/WINALYZE_PRODUCT_BIBLE.md`: fonte canonica, versionabile e aggiornabile.
- `docs/product/WinAlyze_Product_Bible.docx`: edizione professionale destinata alla lettura e alla condivisione.
- `docs/product/source-traceability.md`: registro di lavorazione e matrice dettagliata delle fonti; è un allegato tecnico di manutenzione, non un secondo manuale.

Markdown e DOCX rappresentano lo stesso documento. La matrice di tracciabilità può restare separata per evitare che il manuale principale diventi illeggibile, ma il DOCX include comunque una sintesi delle fonti e del metodo di verifica.

## 4. Pubblico e livelli di lettura

Il documento serve contemporaneamente a:

- proprietario del prodotto e stakeholder, che devono comprendere identità, valore, copertura e maturità;
- utenti e tester, che devono sapere cosa possono fare e come raggiungere ciascuna funzione;
- designer e product manager, che devono comprendere flussi, stati, varianti e limiti;
- sviluppatori e operatori, che devono conoscere architettura, dipendenze dati, flag, configurazioni e release.

Per evitare una trattazione uniforme e troppo tecnica, ogni grande area segue tre livelli:

1. **In breve:** valore e risultato per l'utente.
2. **Uso completo:** navigazione, azioni, filtri, contenuti, stati e casi limite.
3. **Dietro le quinte:** moduli, dati, query, cache, flag, piattaforme e vincoli tecnici.

## 5. Gerarchia delle fonti

Quando due fonti non concordano, vale questo ordine:

1. route, layout, screen e componenti del codice corrente;
2. test correnti che provano raggiungibilità e comportamento;
3. servizi, schema TypeScript/Zod, feature flag e configurazioni runtime;
4. migration Supabase, funzioni Edge e tipi generati;
5. configurazioni Expo/EAS, manifest nativo e workflow CI/E2E;
6. journal e checklist di release per build realmente prodotte o inviate;
7. README di modulo, solo dopo confronto con il codice corrente;
8. cronologia Git per ricostruire lo stato storico;
9. blueprint, handoff e specifiche non implementate, esclusivamente come materiale futuro esplicitamente etichettato.

Il documento non usa il nome di un file o la presenza di una stringa di traduzione come prova sufficiente che una funzione sia disponibile.

## 6. Tassonomia dello stato funzionale

Ogni funzione o superficie riceve uno dei seguenti stati:

| Stato                  | Significato                                                                                | Prova minima                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| **Attiva**             | Raggiungibile nel flusso corrente con configurazione predefinita                           | Route/navigazione e screen effettiva                            |
| **Condizionale**       | Disponibile soltanto con flag, dati, autenticazione, piattaforma o stato partita specifico | Gate e ramo runtime verificati                                  |
| **Nascosta**           | Implementata ma esclusa dalla navigazione o disabilitata per la release corrente           | Codice presente e route/tab non esposta                         |
| **In sviluppo**        | Lavoro concreto presente ma non ancora qualificabile come funzione rilasciata              | Specifica/WIP o codice incompleto chiaramente identificato      |
| **Pianificata**        | Descritta da roadmap, blueprint o handoff senza runtime completo                           | Documento di progetto, mai presentato come disponibile          |
| **Storica**            | Esistita in una versione precedente, sostituita o ritirata                                 | Commit o documento di release verificabile                      |
| **Dipendenza esterna** | Capacità subordinata a servizi, credenziali, store o dati esterni                          | Configurazione e limite documentati                             |
| **Non verificata**     | Evidenza insufficiente o contraddittoria                                                   | Inserita soltanto nell'elenco delle lacune, non tra le capacità |

## 7. Scheda standard di ogni funzione

Ogni funzione documentata deve rispondere, quando applicabile, alle seguenti domande:

- Quale problema risolve e quale risultato offre?
- Dove si trova e come vi si arriva?
- Chi può usarla e quali prerequisiti richiede?
- Che cosa vede inizialmente l'utente?
- Quali azioni, filtri, toggle, selettori, modali e collegamenti sono disponibili?
- Quali dati, statistiche, confronti, segnali o consigli vengono mostrati?
- Come cambiano contenuti e controlli in base allo stato della partita o della sessione?
- Come si comportano caricamento, assenza dati, errore, retry, timeout e funzione disabilitata?
- Che cosa viene memorizzato localmente o in cache?
- Quali differenze esistono tra Android, iOS e web?
- Quali feature flag o dipendenze esterne la condizionano?
- Quali limiti, assunzioni o rischi interpretativi devono essere noti?
- Quali file e test provano la descrizione?

## 8. Architettura editoriale approvata

### Parte I — Identità e orientamento

1. Copertina, metadati e data della fotografia del prodotto.
2. Che cos'è WinAlyze, pubblico, valore e confini del prodotto.
3. Come leggere il documento e legenda degli stati.
4. Mappa sintetica delle principali esperienze.

### Parte II — Versioni, piattaforme e disponibilità

5. Versione applicativa e schema di versionamento.
6. Android, iOS e web: supporto, differenze e limiti.
7. Development, staging, E2E e production.
8. Build iOS/TestFlight e Android/internal track registrate.
9. Feature attive, condizionali e nascoste nella release corrente.

### Parte III — Accesso e navigazione

10. Bootstrap dell'app, sessione e guardie di navigazione.
11. Registrazione, consenso, conferma email e requisiti dei campi.
12. Login, biometria, recupero e reset password.
13. Navigazione primaria, deep link e recupero delle route.

### Parte IV — Homepage e scoperta

14. Oggi: data, calendario, sezioni per lega e apertura partita.
15. Leghe: directory, paesi, preferiti e ricerca globale.
16. Duello: wizard, squadre della stessa lega o di leghe diverse, confronto e analisi.
17. WinAI: scansione, valuebet, filtri, bankroll e schedine.
18. Account: profilo, preferenze, sicurezza, documenti legali ed eliminazione.
19. Pricing nascosto e politica gratuita della prima release.

### Parte V — Area Lega

20. Header, stagione, background, tab e flag di routing.
21. Giornata: round, date, partite e quote 1X2.
22. Classifica: generale, casa, trasferta, gol, ordinamento e zone.
23. Squadre: carousel, posizione, forma e prossima partita.
24. Statistiche: squadre/giocatori, categorie, podio e ranking.
25. Rendimenti: heatmap, categorie, split e confronto tra squadre.
26. Arbitri: disciplina, risultati, medie e ordinamento.
27. Quote: flusso partita-categoria-mercato e normalizzazione bookmaker.
28. Ricerca: giocatori in ritardo, filtri, pressione e dettagli.
29. Evoluzione storica del precedente modulo Predictions verso WinAI.

### Parte VI — Area Partita

30. Resolver della partita, stati upcoming/live/completed e struttura delle tab.
31. Pre-partita: confronto numerico, analisi U/O e 1X2, formazioni ufficiali/frequenti, indisponibili e duelli giocatore.
32. Post-partita: eventi, statistiche, formazioni, sostituzioni, MVP e shot map xG/xGOT.
33. Funzioni condivise tra stati e comportamento quando i dati non sono disponibili.

### Parte VII — Squadre, giocatori e arbitri

34. Profilo squadra e scope lega/stagione.
35. Panoramica, partite, statistiche/heatmap, rosa e formazione ideale.
36. Profilo giocatore e scope competitivo.
37. Sintesi, superpoteri, pro/contro, rating per posizione, statistiche e forma.
38. Profilo arbitro e collegamenti dalla ricerca e dalle partite.

### Parte VIII — Comportamenti trasversali

39. Tema automatico/chiaro/scuro e design system.
40. Lingue supportate e persistenza della preferenza.
41. Accessibilità e feedback aptico.
42. Cache, persistenza, prefetch e funzionamento con rete instabile.
43. Stati loading, empty, error, retry, timeout e fallback.
44. Analytics, logger, Sentry e privacy della telemetria.
45. Feature flag, kill switch e superfici condizionali.

### Parte IX — Architettura tecnica e dati

46. Expo Router e separazione tra route sottili, core, shared e moduli.
47. TanStack Query e orchestrazione dello stato server.
48. Supabase: Auth, Postgres, RPC, RLS, migration ed Edge Function.
49. Flussi dati principali e read model.
50. Contratti, validazione Zod, tipi generati e gestione degli errori.
51. Test unitari, di integrazione, E2E e strumenti di performance.
52. Configurazione Expo/EAS, aggiornamenti e processo di release.

### Parte X — Sicurezza, conformità e limiti

53. Dati account, sessione, biometria e cancellazione permanente.
54. Privacy, Termini e Gioco Responsabile: solo testi e link realmente pubblicati.
55. Permessi di piattaforma e gestione dei segreti.
56. Limiti dei dati, delle metriche predittive e delle quote.
57. Debiti noti, dipendenze esterne e comportamenti non garantiti.

### Parte XI — Evoluzione e riferimento

58. Timeline verificata delle build e dei principali cambi funzionali.
59. Funzioni sostituite, ritirate, nascoste o pianificate.
60. Glossario calcistico, statistico e tecnico.
61. Matrice riassuntiva delle funzionalità e appendice delle fonti.

## 9. Trattamento delle versioni

“Ogni versione” comprende quattro assi distinti:

1. **Versione applicativa:** versione semantica dichiarata (`1.0.0`) e build number remoti.
2. **Piattaforma:** iOS, Android e web.
3. **Ambiente:** development, staging, E2E/preview e production.
4. **Evoluzione funzionale:** milestone verificabili dalla cronologia Git e dai journal di release.

Per ogni build registrata saranno riportati soltanto dati comprovati: data, piattaforma, versione/build number, commit sorgente, canale di distribuzione, controlli eseguiti e differenze funzionali ricostruibili. UUID EAS, URL temporanei degli artefatti e dati operativi non necessari restano fuori dal manuale principale.

Se non esiste prova sufficiente per attribuire una funzione a una build precisa, il documento dichiara il limite invece di dedurlo.

## 10. Trattamento di WinAI e delle funzioni predittive

WinAI viene descritto con particolare cautela:

- distinzione tra probabilità del modello, quota bookmaker, edge, EV, confidenza e risultato reale;
- spiegazione dei filtri e dell'ordinamento senza promettere vincite;
- separazione tra valuebet pending, storico settled, simulazione bankroll e schedina;
- dichiarazione del carattere informativo/analitico dell'app;
- nessuna frase che trasformi metriche stimate in garanzie;
- classificazione separata di eventuali handoff o capacità future non ancora presenti nel runtime.

## 11. Diagrammi e supporti visivi

Il documento include soltanto visuali che migliorano relazioni complesse:

- mappa della navigazione e delle superfici;
- flusso autenticazione/sessione;
- ciclo di una partita upcoming → live → completed;
- architettura route → moduli → query → Supabase;
- flusso WinAI dalla scansione ai tre workspace;
- timeline delle build e delle milestone.

Screenshot dell'app possono essere inclusi solo se ottenuti da una build locale verificata e privi di dati sensibili. In assenza di un runtime affidabile, si preferiscono diagrammi e schemi derivati dal codice, esplicitamente etichettati, senza simulare schermate inesistenti.

## 12. Design del DOCX

- **Preset:** `compact_reference_guide`, adatto a un manuale denso e consultabile.
- **Prima pagina:** pattern `editorial_cover` con titolo, sottotitolo, versione e data; nessuna copertina decorativa che sottragga spazio al contenuto.
- Gerarchia Word reale per titolo e Heading 1–3.
- Sommario navigabile, numerazione pagina e intestazione corrente discreta.
- Tabelle soltanto per confronti realmente tabulari: versioni, stati, disponibilità e matrici.
- Callout coerenti per “Attenzione”, “Limite”, “Funzione nascosta” e “Nota tecnica”.
- Liste numerate e puntate reali, non caratteri simulati.
- Tabelle con geometria esplicita e senza righe ad altezza fissa.
- Grafica sobria coerente con il carattere tecnico/sportivo di WinAlyze, privilegiando leggibilità e densità sostenibile.

## 13. Stile editoriale

- Italiano chiaro, preciso e diretto.
- Terminologia dell'interfaccia identica alla copia italiana corrente quando la funzione è attiva.
- Inglese tecnico conservato soltanto quando è lo standard del dominio, con definizione al primo uso.
- Nessun tono promozionale non dimostrato.
- Nessuna ripetizione di dettagli tecnici che non aiuti il lettore della sezione.
- Esempi concreti per filtri e flussi complessi, senza inventare dati reali.
- Date assolute e formato coerente; nessun riferimento ambiguo come “oggi” nella storia delle release.

## 14. Sicurezza editoriale

Sono esclusi:

- valori di chiavi Supabase, Sentry, PostHog o credenziali EAS/store;
- token, password, account di test e contenuto di file `.env` locali;
- service account, certificati e identificativi non necessari alla comprensione;
- URL temporanei degli artefatti di build;
- dati personali eventualmente presenti in screenshot o log;
- testo legale inventato o parafrasato come se avesse valore contrattuale.

Gli identificativi pubblici dell'app possono apparire soltanto nella sezione tecnica se utili e già presenti nelle configurazioni tracciate.

## 15. Strategia di verifica

### Copertura funzionale

- inventario automatico delle route e dei moduli;
- mappatura route → screen → hook/service → dati → test;
- confronto tra navigazione corrente e route nascoste;
- scansione di feature flag, condizioni di stato e differenze di piattaforma;
- confronto capitolo-per-capitolo con la matrice di copertura.

### Correttezza storica

- ricostruzione delle build dai documenti di release;
- verifica dei commit associati con `git show` e diff rilevanti;
- distinzione tra data di build, data di submit e data del commit;
- nessuna attribuzione quando la cronologia non la prova.

### Qualità Markdown

- controllo link e percorsi;
- controllo heading, indice, placeholder e terminologia;
- scansione anti-segreti sul nuovo contenuto;
- formattazione con gli strumenti già adottati dal repository.

### Qualità DOCX

- costruzione con runtime e dipendenze documentali del workspace;
- audit preset, heading, sezioni, tabelle e accessibilità;
- rendering completo DOCX → PNG;
- ispezione visiva di ogni pagina al 100%;
- correzione e nuovo rendering dopo qualsiasi modifica sensibile al layout;
- privacy scrub dei metadati prima della consegna;
- confronto finale dei contenuti con il Markdown canonico.

## 16. Regole di manutenzione

La copertina riporta una data “Stato del prodotto al”. Ogni aggiornamento futuro deve:

1. aggiornare la baseline commit;
2. rieseguire l'inventario route/moduli/flag;
3. aggiungere le nuove build alla timeline;
4. spostare esplicitamente le funzioni tra gli stati;
5. rigenerare il DOCX dalla fonte Markdown;
6. ripetere i controlli strutturali, visivi e di sicurezza.

## 17. Fuori perimetro

- Implementare o correggere funzioni dell'app.
- Modificare configurazioni di release, database, RLS o servizi esterni.
- Pubblicare nuove build o inviare contenuti agli store.
- Inventare roadmap, prezzi, piani commerciali, testi legali o capacità backend.
- Dichiarare pienamente supportata una piattaforma basandosi soltanto sulla configurazione, senza distinguere ciò che è stato realmente verificato.

## 18. Decisioni approvate

- Un'unica Product Bible stratificata invece di più manuali indipendenti.
- Copertura inclusiva di stato corrente, piattaforme, ambienti, build ed evoluzione storica.
- Due formati dello stesso contenuto: Markdown canonico e DOCX professionale.
- Separazione obbligatoria tra attivo, condizionale, nascosto, in sviluppo, pianificato e storico.
- Profondità sia funzionale sia tecnica, con priorità alla comprensione dell'utente.
- Uso di fonti del repository e verifica esplicita prima di ogni affermazione di completezza.
