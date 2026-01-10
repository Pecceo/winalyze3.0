## Scopo del file

Tracciare in modo coerente lo stato di salute delle performance per ogni modulo dell’app, definire azioni di miglioramento e documentare gli interventi eseguiti.

### Come usarlo (ciclo rapido)

1. Misura un baseline: TTI/TTFB/CPU/memoria, tempi di navigazione, dimensione bundle, query lente.
2. Identifica colli di bottiglia e priorità (lotti di lavoro piccoli, max 1-2 per ciclo).
3. Pianifica la prossima azione e l’obiettivo misurabile (es. "-20% tempo render lista").
4. Esegui, rimisura e aggiorna la tabella con azioni svolte e stato.

### Metriche minime da catturare

- Avvio/navigazione: cold start, tempo apertura schermata, tempo primo render utile (TTI/FP o simili).
- Interazione: fps percepito, jank, tempo risposta interazioni critiche (scroll, tap, search).
- Rete/cache: numero/rate delle query, miss cache, tempo di risposta medio e P95.
- Memoria/CPU: picchi durante liste, grafici, mappe; oggetti in memoria (leak sospetti).
- Peso: bundle/asset critici (immagini, font, grafici) e lazy load dove possibile.

### Legenda stato

- ✅ Completato
- 🟡 In corso
- ⏳ Da fare

### Checklist per moduli

Compila la tabella con valori sintetici; dettagliate le evidenze nel repo (issue/PR) quando possibile.

| Modulo                             | Baseline attuale                               | Colli di bottiglia / note                                                                                         | Prossima azione                                                                                                                                              | Stato |
| ---------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- |
| HOMEPAGE-HOME                      | TTI ~0ms (cache hit, dev) / ricerca 0.65–0.73s | TTI misurato a 0ms perché dati arrivano da cache; serve baseline senza cache (cold start reale). Ricerca ora <1s. | Rifare 3 run con cache svuotata (app reload + clear storage) per TTI reale; controllare FPS scroll e shimmer; se TTI >5s ottimizzare fetch/UI.               | 🟡    |
| HOMEPAGE-TODAY                     | N/A (non misurato)                             | Scheda giornata con liste eventi live/upcoming; rischio CPU/jank su timer e polling; immagini/simboli multiple    | Raccogli baseline: tempo apertura schermata, FPS scroll, costo timers/polling (Flipper perf + React Profiler). Verificare virtualizzazione liste e memo row. | 🟡    |
| HOMEPAGE-DUELS                     | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| HOMEPAGE-PRICE                     | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| HOMEPAGE-ACCOUNT                   | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| LEAGUES-MATCHDAY                   | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| LEAGUES-STANDINGS                  | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| LEAGUES-TEAMS                      | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| LEAGUES-STATISTICS                 | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| LEAGUES-PERFORMANCE                | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| LEAGUES-REFEREE                    | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| LEAGUES-QUOTES                     | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| TEAM-OVERVIEW                      | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| TEAM-MATCHES                       | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| TEAM-STATISTICS                    | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| TEAM-ROSTER                        | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| TEAM-FORMATIONS                    | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| PLAYER-SYNOPSIS                    | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| PLAYER-STATISTICS                  | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| PLAYER-FORM                        | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| MATCH-COMPLETED-EVENTS             | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| MATCH-COMPLETED-STATISTICS         | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| MATCH-COMPLETED-FORMATIONS         | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| MATCH-COMPLETED-BALL-COORDINATES   | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| MATCH-UPCOMING-COMPARE             | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| MATCH-UPCOMING-ANALYSIS            | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| MATCH-UPCOMING-OFFICIALS           | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |
| MATCH-UPCOMING-COMBINED-FORMATIONS | %                                              |                                                                                                                   |                                                                                                                                                              | ⏳    |

### Piano operativo rapido – HOMEPAGE-HOME (senza tool extra)

- **Log TTI in codice**: `HomeScreen` logga `perf:tti` (`Homepage.Home.Perf.TTI`) al termine del caricamento leghe; il timer ora si azzera a ogni mount/refetch per evitare valori gonfiati.
- **Misura manuale**:
  - Avvia l’app in dev, apri Home e annota `ttiMs` e `leaguesCount` dai log (svuota cache se vuoi TTI reale: clear storage o reinstall dev client).
  - Esegui 3 run cold start e calcola media.
  - Nota eventuali jank durante scroll (osservazione manuale) e se la lista leghe mostra shimmer per >1s.
- **Check rapidi** (senza strumenti):
  - Verifica che lo scroll resti fluido con 15–20 card di leghe.
  - Prova ricerca: digita 3–4 caratteri, controlla se appare `search:success` <1s; se >1.5s, annota.
- **Dove salvare i numeri**: aggiorna la riga HOMEPAGE-HOME nella tabella con media TTI, eventuale jank notevole e azione successiva.

### Raccolta automatica (web)

- In web (`expo start --web`), i log TTI e ricerca vengono salvati automaticamente in `localStorage` (`homePerfMetrics`) e in `window.__HOME_PERF_METRICS__`.
- Per esportare: apri console e usa `getHomePerfMetrics()` oppure `window.__HOME_PERF_METRICS__`; per pulire `clearHomePerfMetrics()`.
- Questo evita copia/incolla dei log: esegui 3 run, poi esporta l’array e calcola le medie.

### Suggerimenti operativi

- Tenere le azioni piccole e misurabili; chiudere con prima/dopo numerico.
- Annotare tool usati (Profiler React Native, Flipper, perf monitor, bundle analyzer) e versioni.
- Collegare PR/issue per tracciare interventi e outcome.
- Quando un modulo è ✅, fissare una soglia di regressione (es. non superare +10% tempo render) e monitorarla.
