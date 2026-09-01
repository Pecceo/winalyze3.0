# WinAlyze Remediation Ledger

Fonte: backlog smoke test iniziale e Wave 0. Questo ledger va aggiornato a ogni wave; non autorizza modifiche fuori dalla wave assegnata.

| ID      | Area                                                            | Severità | Stato         | Wave                           | Blocker / nota                                                      |
| ------- | --------------------------------------------------------------- | -------: | ------------- | ------------------------------ | ------------------------------------------------------------------- |
| AUTH-01 | Creazione account / Auth Display name                           |       P1 | BLOCKED       | W3                             | Serve conferma del metadata mostrato dalla Dashboard Supabase.      |
| AND-01  | Android logo assente su device reale                            |       P2 | INVESTIGATING | W4                             | Da verificare su build/device fisico.                               |
| LMD-01  | League Matchday kickoff “Da definire”                           |       P1 | BLOCKED       | W3                             | Il modello non conserva semantica kickoff confermato/provvisorio.   |
| LST-01  | League Statistics: team top 10 + Mostra altro                   |       P2 | PENDING       | W5                             | —                                                                   |
| LST-02  | League Statistics: player averages dopo 3 partite e card avviso |       P1 | READY         | W5                             | Gate 5 partite identificato; UI separata.                           |
| LTM-01  | League Teams scroll lento                                       |       P2 | INVESTIGATING | W4                             | Profilazione necessaria.                                            |
| LPR-01  | League Performance low dot e intestazioni                       |       P2 | READY         | W5                             | Low dot verificato; proposta UX da definire.                        |
| TOV-01  | Team Overview: performance/key players dopo 3 partite           |       P1 | PENDING       | W2                             | Da allineare al contratto fixture finale.                           |
| TST-01  | Team Statistics: chip coerenti, ranking dopo 3 partite, Shotmap |       P1 | READY         | W2                             | Gate assente; elementi UI separabili.                               |
| TRO-01  | Team Roster: coach stagionale/storico                           |       P1 | BLOCKED       | W3                             | Relazioni coach temporali/provider incomplete.                      |
| TFO-01  | Team Formations: dati dopo 3 partite                            |       P1 | PENDING       | W2                             | Da allineare al contratto fixture finale.                           |
| TIF-01  | Team Ideal Formation: escludere lineup non finali               |       P0 | VERIFIED      | W1B                            | Replay locale, pgTAP semantico e integrità RPC verificati.          |
| PHD-01  | Player header: ordine stagioni                                  |       P2 | PENDING       | W5                             | —                                                                   |
| PSY-01  | Player Synopsis / future fixture contamination                  |       P0 | VERIFIED      | W1B                            | Lineup storiche filtrate sul contratto finale canonico.             |
| PST-01  | Player Statistics dribbling incoerente                          |       P0 | BLOCKED       | W3                             | Necessari payload provider e mapping ingest.                        |
| PST-02  | Player Statistics: metriche portiere per non-portieri           |       P2 | PENDING       | W5                             | —                                                                   |
| PST-03  | Player Statistics: chip coerenti                                |       P3 | PENDING       | W5                             | —                                                                   |
| PFO-01  | Player Form: chip coerenti                                      |       P3 | PENDING       | W5                             | —                                                                   |
| PFO-02  | Player Form: i18n sub/out                                       |       P2 | BLOCKED       | W3                             | Token sorgente assenti/semanticamente non provati.                  |
| MCE-01  | Completed Events: badge minutaggio trasparente                  |       P3 | PENDING       | W5                             | —                                                                   |
| MCE-02  | Completed Events: rating sostituti                              |       P2 | PENDING       | W4                             | Disponibilità dato da verificare.                                   |
| MCF-01  | Completed Formations: coach fixture-aware                       |       P1 | BLOCKED       | W3                             | Necessario coach fixture/provider o tenure valida.                  |
| MUP-01  | Upcoming popup mercati copy/design                              |       P3 | PENDING       | W5                             | —                                                                   |
| MUA-01  | Upcoming Analysis 1X2 orientazione storica                      |       P0 | VERIFIED      | W1A                            | Test hook/regressione Wave 1A verdi.                                |
| MUA-02  | Upcoming Analysis Team U/O orientazione storica                 |       P0 | VERIFIED      | W1A                            | Test hook/regressione Wave 1A verdi.                                |
| MUA-03  | Upcoming Analysis Team Multigol orientazione storica            |       P0 | VERIFIED      | W1A                            | Test hook/regressione Wave 1A verdi.                                |
| MUA-05  | Audit orientazione Analysis Double Chance                       |       P0 | VERIFIED      | W1A.1                          | Corretto lato storico; 1X/X2 testati. 12 non è esposto da Analysis. |
| MUA-06  | Audit orientazione Analysis DNB                                 |       P0 | VERIFIED      | W1A.1                          | Corretto lato storico; pareggio DNB verificato come void.           |
| MUC-01  | Upcoming Compare 1X2 probabilità                                |       P1 | BLOCKED       | W4                             | Snapshot pre-match/modello necessari.                               |
| MUA-04  | Upcoming Analysis statistic U/O Squadra                         |       P1 | INVESTIGATING | W4                             | Separato dai goal classici; semantica UI da confermare.             |
| MUC-02  | Upcoming Compare statistico parate                              |       P1 | BLOCKED       | Snapshot pre-match necessario. |
| MUH-01  | Upcoming H2H statistiche mancanti                               |       P1 | PENDING       | W4                             | —                                                                   |
| HWI-01  | Homepage WinAI visual/copy                                      |       P3 | PENDING       | W5                             | —                                                                   |
| HSE-01  | Home Search completezza/latenza Lautaro                         |       P1 | READY         | W1B                            | Ranking top-10 e race verificati; fuori da 1A.                      |
| FCT-01  | Normalizzazione cross-surface degli status finali               |       P1 | PENDING       | W2                             | Player Form e Player Statistics hanno drift: solo FT / FT,AET,FTP.  |

## Regola stato

- `READY`: evidenza sufficiente per una wave delimitata.
- `BLOCKED`: manca evidenza esterna o di provenance indispensabile.
- `IMPLEMENTED`: codice della wave applicato ma non ancora verificato/committato.
