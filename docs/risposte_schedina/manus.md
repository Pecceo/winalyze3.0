# Revisione Tecnica della Logica della Categoria "Schedina" di WinAI

**Autore:** Manus AI
**Data:** 21 Aprile 2026

## Verdetto Sintetico

La logica di costruzione delle schedine di WinAI è ben strutturata e rispetta i vincoli di prodotto dichiarati, in particolare per quanto riguarda l'unicità delle pick tra le schedine e l'assenza di fixture duplicati all'interno della stessa schedina. Il sistema di scoring è sofisticato, con pesi differenziati per tipo di schedina che riflettono correttamente gli obiettivi di prodotto (value per la singola, stabilità per la bomba). La gestione delle penalità e la normalizzazione dei parametri chiave sono implementate in modo coerente. Tuttavia, sono stati identificati alcuni rischi potenziali legati alla robustezza dello scoring in scenari di pool limitati o con distribuzioni anomale dei dati, e la formula di `oddFit` potrebbe essere affinata per una maggiore granularità.

## Punti Forti

1.  **Differenziazione dei Profili di Schedina:** I `PROFILES` definiti in `schedina.ts` (righe 56-110) mostrano una chiara e intenzionale variazione dei pesi per `probability`, `value`, `edge`, `confidence` e `oddFit` per ciascun tipo di schedina (singola, doppia, tris, poker, multipla, bomba). Questo permette al selettore di privilegiare correttamente le valuebet con quote più alte e `expectedValue` per la `singola`, e quelle con maggiore `modelProbability` e `confidence` per la `bomba`, come evidenziato dal test `lets bomba prefer stable picks while singola keeps the strongest standalone value` in `schedina.test.ts` (righe 131-166).
2.  **Gestione del Riuso e dei Duplicati:** Il sistema implementa efficacemente il vincolo di "zero riuso globale" delle pick tra schedine diverse (`usedIds` in `buildWinAiSchedinaTickets`, riga 332) e il divieto di includere più di una pick dallo stesso fixture all'interno della stessa schedina (`selected.some((entry) => entry.row.fixtureId === candidate.row.fixtureId)` in `chooseBestCandidate`, riga 254). Questo riduce il rischio di schedine eccessivamente dipendenti da un singolo evento o pick, migliorando l'esperienza utente e la percezione di diversificazione.
3.  **Ordine di Selezione per Scarsità:** L'ordine di costruzione delle schedine (`WINAI_SCHEDINA_BUILD_ORDER`, righe 19-26) dalla `bomba` alla `singola` è logico e funzionale. Priorizzare le schedine con più leg (bomba) assicura che le pick più adatte a queste combinazioni complesse vengano selezionate per prime, massimizzando la possibilità di costruire schedine complete e riducendo il rischio che pick essenziali vengano "consumate" da schedine più piccole.
4.  **Normalizzazione e Calcolo dei Parametri:** Le funzioni di normalizzazione per `confidence` (`normalizeWinAiSchedinaConfidence`, righe 118-121), `expectedValue` (`resolveWinAiSchedinaExpectedValue`, righe 123-134) ed `edge` (`resolveWinAiSchedinaEdge`, righe 137-148) sono robuste e gestiscono correttamente i valori nulli e i formati diversi (es. confidence come percentuale o frazione). La derivazione di `modelProbability` in `queries.ts` (righe 225-248) garantisce la disponibilità di questo dato anche quando non esplicitamente fornito.
5.  **Penalità per Diversificazione:** L'introduzione di penalità soft per `leagueId`, `marketFamily` e `fixtureId` già usati (righe 257-266 in `chooseBestCandidate`) è un meccanismo efficace per promuovere la diversificazione all'interno delle schedine e tra le schedine, riducendo la concentrazione del rischio.

## Rischi o Bug Potenziali

1.  **Sensibilità dello Scoring a Pool Piccoli/Anomali (Severità: Alta):** In scenari con un pool molto limitato di candidate o con candidate che presentano valori estremi (es. quote altissime ma bassa probabilità, o viceversa), la formula di scoring potrebbe non selezionare sempre le "migliori" valuebet in modo intuitivo. La normalizzazione di `expectedValue` e `edge` dividendo per costanti fisse (0.35 e 0.18 rispettivamente) assume un range massimo implicito per questi valori. Se `EV` o `Edge` superano significativamente questi valori, il `clamp` li limiterà a 1, perdendo granularità. Questo potrebbe portare a un appiattimento delle differenze tra pick eccezionali e buone pick, specialmente per la `singola` che dovrebbe valorizzare il `value` standalone.
2.  **Formula `oddFit` (Severità: Media):** La formula `1 - Math.abs(odd - profile.targetOdd) / profile.oddSpread` (riga 160 in `schedina.ts`) penalizza linearmente le quote che si allontanano dalla `targetOdd`. Sebbene funzionale, il `oddSpread` fisso per ogni profilo potrebbe non catturare la complessità della "desiderabilità" di una quota. Ad esempio, una quota leggermente più alta della `targetOdd` ma comunque con buon `EV` potrebbe essere penalizzata eccessivamente, mentre una quota molto bassa potrebbe essere preferita se rientra nello `oddSpread` anche se con `EV` inferiore. Questo è particolarmente rilevante per la `singola` dove la "qualità" della quota è cruciale.
3.  **Impatto delle Penalità Globali (Severità: Media):** Le penalità `globalFixturePenalty`, `globalLeaguePenalty` e `globalFamilyPenalty` (righe 261-266 in `schedina.ts`) sono fisse (0.09 e 0.025). Sebbene utili per la diversificazione, la loro intensità fissa potrebbe essere troppo rigida. In un pool di candidate omogeneo (es. molte pick dallo stesso campionato o market family ma tutte di alta qualità), queste penalità potrebbero escludere pick ottimali a favore di pick meno performanti ma più "diverse". Questo potrebbe sacrificare la qualità complessiva della schedina per la diversificazione, specialmente quando il pool è ristretto.
4.  **Gestione dei Dati Nulli/Mancanti (Severità: Bassa):** Sebbene le funzioni di normalizzazione gestiscano i `null` e `undefined`, l'assenza di `modelProbability`, `expectedValue` o `edge` (che porta a `null` in `buildCandidate`, riga 194) esclude completamente una candidate. Questo è un comportamento sicuro, ma in un contesto di dati imperfetti, potrebbe ridurre drasticamente il pool di candidate disponibili, specialmente per i tipi di schedina che richiedono molte leg.

## Miglioramenti Consigliati

1.  **Normalizzazione Dinamica di EV ed Edge:** Invece di dividere `expectedValue` per 0.35 e `edge` per 0.18, si potrebbe considerare una normalizzazione basata sulla distribuzione attuale del pool di candidate. Ad esempio, utilizzare percentili o una funzione logaritmica per mappare `EV` ed `Edge` su un intervallo 0-1, preservando meglio la granularità e la differenziazione tra le pick. Questo renderebbe lo scoring più adattivo a pool di candidate diversi.
2.  **Affina la Formula `oddFit`:**
    - **`oddFit` Asimmetrico:** Implementare un `oddFit` che penalizzi in modo diverso le quote sotto e sopra la `targetOdd`. Ad esempio, penalizzare meno una quota leggermente più alta (che offre più valore) rispetto a una quota più bassa (che offre meno valore ma maggiore probabilità percepita).
    - **`oddFit` Adattivo:** Rendere `oddSpread` dinamico in base alla varianza delle quote nel pool di candidate per un dato `kind` di schedina, o in base alla `modelProbability` della pick stessa. Questo permetterebbe una valutazione più contestuale della "bontà" di una quota.
3.  **Ponderazione Dinamica delle Penalità:** Le penalità per campionato, market family e fixture già usati potrebbero essere dinamiche, scalando in base alla dimensione del pool di candidate o alla loro qualità media. Ad esempio, se il pool è molto ristretto e omogeneo, le penalità potrebbero essere leggermente ridotte per evitare di scartare troppe pick di alta qualità. Si potrebbe anche introdurre un "budget" di penalità per schedina, permettendo una maggiore flessibilità.
4.  **Tie-break Avanzato:** L'attuale tie-break in `buildWinAiSchedinaTickets` (righe 323-327) ordina le candidate per `max(scores[kind])` decrescente e poi per `kickoffAt` crescente. Si potrebbe aggiungere un ulteriore criterio di tie-break, come la `confidence` o l'`edge` per il profilo specifico della schedina, per affinare la selezione quando più candidate hanno score simili.
5.  **Metriche Aggiuntive per lo Scoring:** Considerare l'introduzione di metriche aggiuntive nello scoring, come la "liquidità" del mercato (se disponibile) o la "popolarità" del fixture/campionato, per affinare ulteriormente la selezione in base a profili di rischio/opportunità più complessi. Ad esempio, per la `bomba`, si potrebbe dare un piccolo bonus a pick provenienti da campionati molto popolari per aumentare l'attrattiva.

## Test Aggiuntivi Suggeriti

1.  **Test di Stress con Pool Piccoli/Estremi:**
    - **Pool Minimo:** Testare la costruzione delle schedine con un numero di candidate appena sufficiente per costruire tutte le schedine (es. 21 pick per 6 schedine complete). Verificare che tutte le schedine vengano costruite correttamente e che i vincoli siano rispettati.
    - **Pool con Quote Estreme:** Creare un pool di candidate con alcune pick a quote molto alte (es. > 10.0) e altre a quote molto basse (es. < 1.3). Verificare come lo scoring e l'`oddFit` influenzano la selezione per ogni tipo di schedina, specialmente `singola` e `bomba`.
    - **Pool Omogeneo:** Testare con un pool di candidate dove la maggior parte delle pick proviene dallo stesso campionato o market family. Verificare l'impatto delle penalità sulla diversificazione e sulla qualità finale delle schedine.
2.  **Test di Sensibilità dei Pesi:** Variare leggermente i pesi nei `PROFILES` (es. aumentare/diminuire il peso di `value` per la `singola` o `probability` per la `bomba`) e osservare come cambia la composizione delle schedine. Questo aiuterebbe a comprendere la robustezza dei pesi attuali e a identificare opportunità di ottimizzazione.
3.  **Test di `oddFit` con Diverse Distribuzioni di Quote:** Creare scenari di test specifici per la funzione `resolveOddFit` con quote che si trovano esattamente sulla `targetOdd`, leggermente sopra, leggermente sotto, e molto distanti. Verificare che il comportamento sia quello atteso e che la penalizzazione sia proporzionata all'obiettivo del profilo di schedina.
4.  **Test di Efficacia delle Penalità:** Disabilitare temporaneamente le penalità globali (`globalFixturePenalty`, `globalLeaguePenalty`, `globalFamilyPenalty`) e confrontare la diversificazione e la qualità delle schedine risultanti. Questo aiuterebbe a quantificare l'impatto di queste penalità e a valutarne l'equilibrio.
5.  **Test di Robustezza ai Dati Mancanti:** Creare candidate con `modelProbability`, `expectedValue` o `edge` nulli in diverse combinazioni e verificare che il sistema gestisca correttamente l'esclusione di queste candidate senza blocchi o errori inattesi.

## Proposta di Scoring Migliorata (Esempio Concettuale)

Per affrontare i rischi legati alla normalizzazione fissa e alla granularità di `oddFit`, si potrebbe adottare un approccio più dinamico e contestuale. La seguente è una proposta concettuale per la formula di scoring, che richiederebbe un'analisi più approfondita e test per la sua implementazione:

```typescript
function resolveDynamicScore(
  candidate: Candidate,
  profile: Profile,
  poolStats: PoolStatistics,
): number {
  const normalizedProbability = clamp(candidate.row.modelProbability);

  // Normalizzazione adattiva di EV ed Edge basata su percentili del pool
  const dynamicValueScore = clamp(mapToPercentile(candidate.ev, poolStats.evDistribution));
  const dynamicEdgeScore = clamp(mapToPercentile(candidate.edge, poolStats.edgeDistribution));

  // oddFit asimmetrico e adattivo
  let dynamicOddFit = 0;
  if (candidate.row.odd !== null) {
    const diff = candidate.row.odd - profile.targetOdd;
    if (diff >= 0) {
      // Quota uguale o superiore al target (potenziale più valore)
      dynamicOddFit = clamp(1 - diff / (profile.oddSpread * 1.2)); // Penalità più soft per quote più alte
    } else {
      // Quota inferiore al target (potenziale meno valore, più stabilità)
      dynamicOddFit = clamp(1 - Math.abs(diff) / (profile.oddSpread * 0.8)); // Penalità più severa per quote più basse
    }
    // Considerare anche la varianza delle quote nel pool per un oddSpread più dinamico
  }

  // Penalità dinamiche: scalano con la dimensione del pool o la qualità media
  const dynamicLeaguePenalty =
    candidate.row.leagueId !== null && poolStats.leagueUsage[candidate.row.leagueId] > 1
      ? 0.055 * (poolStats.leagueUsage[candidate.row.leagueId] / poolStats.averageLeagueUsage)
      : 0;
  // ... altre penalità dinamiche

  const baseScore =
    profile.probability * normalizedProbability +
    profile.value * dynamicValueScore +
    profile.edge * dynamicEdgeScore +
    profile.confidence * candidate.confidence +
    profile.oddFit * dynamicOddFit;

  return baseScore - dynamicLeaguePenalty; // ... altre penalità
}

// poolStats sarebbe un oggetto pre-calcolato contenente distribuzioni (es. percentili) di EV, Edge,
// e statistiche di utilizzo per leghe/market family nel pool di candidate iniziale.
// mapToPercentile sarebbe una funzione che mappa un valore al suo percentile (0-1) in una data distribuzione.
```

Questa proposta introduce:

- **Normalizzazione Adattiva:** Utilizza `poolStats` (statistiche pre-calcolate sul pool di candidate) per normalizzare `EV` ed `Edge` in base alla loro distribuzione effettiva, anziché costanti fisse. Questo preserva la differenziazione tra le pick indipendentemente dal range assoluto dei valori.
- **`oddFit` Asimmetrico e Dinamico:** Differenzia la penalizzazione per quote sopra o sotto la `targetOdd`, riflettendo che una quota leggermente più alta potrebbe essere desiderabile per il valore. Il `oddSpread` potrebbe essere reso più dinamico.
- **Penalità Dinamiche:** Le penalità scalano in base all'utilizzo effettivo di leghe/market family nel pool, rendendole meno rigide in scenari di pool omogenei.

L'implementazione di questa proposta richiederebbe un'analisi iniziale del pool di candidate per calcolare `poolStats`, aggiungendo un piccolo overhead ma potenzialmente migliorando significativamente la qualità e l'adattabilità dello scoring.
