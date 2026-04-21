**Verdetto sintetico**
La logica rispetta i vincoli di prodotto, separa correttamente i profili di rischio e garantisce l'unicità globale delle pick. Il selettore è funzionalmente valido ma presenta criticità nella gestione della correlazione tra fixture (penalità soft insufficiente) e nella compressione del segnale EV/edge. Ordine di costruzione e ponderazione sono coerenti con gli obiettivi dichiarati.

**Punti forti**

- Ponderazione progressiva: il peso di `probability` e `confidence` aumenta con le gambe (bomba 0.44/0.27), mentre `value` ed `edge` dominano la singola (0.38/0.18). Allinea correttamente il profilo alla complessità del ticket.
- Unicità garantita: `usedIds` blocca il riuso globale della stessa pick. `selected.some(...)` blocca duplicati di fixture all'interno dello stesso ticket.
- Ordine di costruzione ottimizzato: `WINAI_SCHEDINA_BUILD_ORDER` parte da `bomba` (6) e scende a `singola` (1). Riserva le candidate più stabili per i ticket più difficili, riducendo il rischio di "insufficient" per scarsità.
- Normalizzazione robusta: `clamp` su probabilità, EV/0.35, edge/0.18 e confidence (scala 0-100 gestita) mantiene tutti i fattori in [0,1], evitando outlier dominanti.
- Fallback coerenti: pool insufficiente restituisce `status: 'insufficient'` senza crash. Dati nulli o passati vengono esclusi a monte (`outcome !== 'pending'`, `odd > 1.15`, `kickoff >= now`).

**Rischi o bug potenziali (ordinati per severità)**

1. **Alta correlazione cross-ticket**: il riuso di fixture è solo penalizzato (`globalFixturePenalty: 0.09`), non bloccato. Schedine diverse possono condividere lo stesso evento, esponendo l'utente a rischio sistemico se quel match fallisce.
2. **Soglia EV compressa**: `normalizeValue = clamp(value / 0.35)`. Un EV di 0.07 (già significativo nel betting) ottiene score 0.2. Differenzia male candidate con EV reale positivo ma moderato, favorendo artificialmente pick con EV > 0.3.
3. **Penalità non normalizzate**: le penalità (max ~0.24 totali) sono sottratte a uno score già clamped a [0,1] in `buildCandidate`, ma non vengono ri-clampate in `chooseBestCandidate`. Può generare score negativi che alterano l'ordinamento in modo non lineare.
4. `oddFit` rigido: `clamp(1 - Math.abs(odd - targetOdd) / oddSpread)` penalizza eccessivamente deviazioni minime. Pick con EV alto ma quota leggermente fuori target perdono competitività ingiustificata.
5. **Tie-break deterministico**: in caso di score pari, manca un criterio esplicito oltre al timestamp. Può favorire pick meno liquide o con kickoff ravvicinato senza giustificazione analitica.

**Miglioramenti consigliati**

- Convertire `globalFixturePenalty` in blocco hard: `if (input.usedFixtureIds.has(...)) continue;`. Elimina la correlazione cross-ticket a costo zero di UX (il pool è già filtrato pending/future).
- Ricalibrare normalizzazione EV/edge: usare soglie dinamiche o percentile-based, oppure abbassare il divisore EV a `0.15` e edge a `0.08` per preservare la differenziazione su valuebet realistiche.
- Applicare `clamp(score, 0, 1)` dopo la sottrazione delle penalità in `chooseBestCandidate`.
- Sostituire `oddFit` lineare con funzione gaussiana o a campana troncata per evitare penalità brusche su quote vicine al target.
- Introdurre tie-break basato su `marketKey` (liquidità implicita) o `confidenceScore` invece del solo timestamp.

**Test aggiuntivi suggeriti**

1. Verifica blocco correlazione: generare pool con 12 candidate su 3 fixture. Confermare che nessuna schedina condivida fixture se il blocco è hard.
2. Sensibilità soglia EV: test con EV distribuiti uniformemente in [0.02, 0.40]. Misurare variazione di rank e diversificazione per tipo di ticket.
3. Pool critico < 21: simulare 18 candidate valide. Verificare che bomba/multipla diventino `insufficient` e singola/doppia preservino le pick migliori.
4. Impatto penalità: confrontare output con e senza `globalLeaguePenalty` e `globalFamilyPenalty`. Quantificare la sovrapposizione di mercato tra ticket.
5. Edge case quote estreme: candidate con `odd > 5.0` e `modelProbability < 0.25`. Verificare che non vengano inserite in bomba/multipla per errore di `oddFit`.

**Proposta di scoring migliorata**

```ts
// Sostituire normalizeValue/normalizeEdge con soglie realistiche
const normalizeValue = (v: number) => clamp(v / 0.15);
const normalizeEdge = (v: number) => clamp(v / 0.08);

// In chooseBestCandidate, applicare clamp post-penalità
const adjustedScore = clamp(
  candidate.scores[kind] -
    leaguePenalty -
    familyPenalty -
    globalFixturePenalty -
    globalLeaguePenalty -
    globalFamilyPenalty,
  0,
  1,
);

// Tie-break esplicito
if (adjustedScore === bestScore) {
  const tieBreak =
    candidate.confidence * 0.5 +
    candidate.ev * 0.3 +
    (candidate.row.odd ? 1 / candidate.row.odd : 0.2);
  const bestTieBreak = best
    ? best.confidence * 0.5 + best.ev * 0.3 + (best.row.odd ? 1 / best.row.odd : 0.2)
    : -1;
  if (tieBreak > bestTieBreak) {
    best = candidate;
    bestScore = adjustedScore;
  }
} else if (adjustedScore > bestScore) {
  best = candidate;
  bestScore = adjustedScore;
}
```

Questa modifica preserva la struttura esistente, corregge la compressione del segnale EV/edge, normalizza l'output post-penalità e introduce un tie-break basato su stabilità e probabilità implicita, senza alterare i vincoli di prodotto.
