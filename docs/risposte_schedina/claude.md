Il file `queries.ts` non è accessibile nel filesystem, quindi lo escludo dalla review. L'analisi si basa su `schedina.ts`, `schedina_test.ts`, `schemas.ts` e la migration SQL.

---

## Review: WinAI Schedina Selector

### Verdetto sintetico

La struttura è solida e ben ingegnerizzata: i profili per tipo di schedina sono coerenti con l'intenzione di prodotto, la pipeline di candidati è robusta e il test suite copre i casi principali. Esistono però tre rischi non trascurabili — uno architetturale, uno algoritmico e uno di user experience — che in certi scenari di pool reale possono degradare silenziosamente la qualità delle schedine senza rompere alcun constraint. Nessun bug bloccante, ma interventi mirati sono consigliati prima di esporre le schedine a utenti critici.

---

### Punti forti

**Formula di scoring coerente con i profili.** I pesi sommano sempre a 1.0 in tutti e sei i profili (verificato). Il gradiente è corretto: passando da `singola` a `bomba`, il peso su `value` scende da 0.38 a 0.11 e quello su `probability`+`confidence` cresce da 0.38 a 0.71. La singola è genuinamente orientata al value standalone, la bomba alla stabilità.

**Build order per scarsità è logicamente corretto.** Costruire prima `bomba` (6 pick) e ultima `singola` (1 pick) è la scelta giusta per garantire che il ticket con più vincoli non rimanga parziale per mancanza di pool. Il test con 21 candidate lo verifica esattamente.

**Penalità soft ben calibrate.** Il sistema a tre livelli (penalità locale per league/family dentro la schedina, penalità globale soft per fixture già usati in altre schedine) è un buon compromesso tra diversificazione e qualità. Non blocca arbitrariamente ma scoraggia la concentrazione.

**Normalizzazione difensiva.** `clamp` con guardia `Number.isFinite`, `normalizeWinAiSchedinaConfidence` che gestisce sia valori in [0,1] che in scala 0-100, `resolveWinAiSchedinaExpectedValue` con fallback su `modelProbability * odd - 1`. Tutti i casi nulli sono gestiti prima che il candidato entri nel pool.

**Test suite funzionale.** I quattro test coprono: conteggi e unicità globale, unicità fixture dentro la schedina, correttezza matematica di combinedOdd/ticketProbability, insufficienza quando il pool è vuoto/invalido, e la discriminazione singola-value vs bomba-stable.

---

### Rischi e bug potenziali (per severità)

#### 🔴 Severità alta

**1. Disallineamento tra scorer SQL e scorer TypeScript (rischio silenzioso, impatto su singola).**

Il SQL pre-filtra le candidate ordinandole per `quality_score` con pesi fissi `(0.34, 0.25, 0.18, 0.18, 0.05)` e `targetOdd=1.7 / spread=1.3`. Questi parametri non corrispondono ad alcuno dei sei profili TypeScript. In particolare, una pick ideale per la `singola` (EV alto, quota 3.5-5, probabilità 0.25-0.35) può ricevere un `quality_score` SQL mediocre e finire fuori dai 160 candidati inviati al client — prima ancora che TypeScript abbia la possibilità di valutarla col profilo corretto. Il pool SQL è un pre-filtro che potrebbe sistematicamente sottorappresentare i candidati high-value/high-odd che la `singola` cercherebbe.

**2. La `singola` riceve gli scarti strutturali del build order.**

La singola viene costruita per ultima, dopo che bomba (6 pick), multipla (5), poker (4), tris (3), doppia (2) hanno già consumato i loro candidati. Con un pool di 21 pick (scenario minimo del test), la singola ottiene esattamente l'unica pick rimasta — non la pick con miglior punteggio per profilo singola, ma semplicemente quella sopravvissuta. Con pool più abbondanti (es. 80+ pick) il problema è meno acuto, ma non scompare mai del tutto poiché i candidati con EV alto tendono ad avere anche probability e confidence buone, rendendoli attrattivi anche per bomba/multipla. Il test `standalone-value` verifica un caso favorevole appositamente costruito (quota=6, molto scomoda per bomba), ma non garantisce il comportamento in scenari reali misti.

#### 🟡 Severità media

**3. Il peso di `oddFit` (0.06 fisso su tutti i profili) è troppo basso per avere effetto reale.**

Con peso al 6%, anche una corrispondenza perfetta di quota vale 0.06 punti score, mentre una probabilità 0.70 vale già 0.44 punti nella bomba. In pratica, il `targetOdd` e `oddSpread` per profilo sono decorativi. Se l'intenzione è orientare davvero la bomba verso quote ~1.55 e la singola verso quote ~2.45, il peso dovrebbe essere almeno 0.10-0.12, con compensazione proporzionale sugli altri pesi.

**4. La regola "zero riuso globale" può sacrificare la qualità su pool piccoli senza segnalarlo.**

Una pick usata in `bomba` non può mai comparire in `singola` o `doppia`, nemmeno se fosse di gran lunga la migliore per quel profilo. Su pool piccoli (sotto 30-40 candidate valide), questo può lasciare alla `singola` una pick con score profilo 0.40 quando quella ottimale era 0.72 ma già consumata. Non c'è alcuna metrica che esponga questo degrado silenzioso — `qualityScore` nel ticket è calcolato sulle pick selezionate, non confrontato con il best disponibile.

**5. `resolveFamilyKey` con fallback a `'market'` per tutti i nullId.**

Quando `marketKey`, `marketLabel` e `marketId` sono tutti null, la chiave diventa letteralmente `'market'`. Tutte queste pick vengono trattate come la stessa famiglia, accumulando penalità reciproche. In un pool con molte pick orfane di metadati di mercato, la penalità famiglia gonfia artificialmente e penalizza pick buone per coincidenza di dato mancante.

**6. Doppio calcolo di `buildCandidate` in `buildWinAiSchedinaPage`.**

```typescript
const candidatesCount = rows.filter((row) => buildCandidate(row, nowMs) !== null).length;
```

`buildCandidate` viene invocata una seconda volta su tutto il pool solo per contare. Con `Date.now()` come default, se `nowMs` viene passato esplicitamente, le due chiamate sono coerenti; ma se `nowMs` differisce tra le due (chiamata senza argomento), il conteggio può divergere dai ticket effettivamente costruiti. Non è un bug nell'uso normale, ma è fragile.

#### 🟢 Severità bassa

**7. Tie-breaking solo per timestamp di kickoff.**

Quando due candidate hanno identico adjusted score, viene preferita quella con kickoff più vicino. Questa logica ha senso per rilevanza temporale, ma non ha relazione con la qualità di scommessa. Un tie-break su `ev` discendente sarebbe più coerente con gli obiettivi del selettore.

**8. Nessun cap su `combinedOdd` della bomba.**

Se quote mediamente alte entrassero nella bomba (scenario improbabile ma non impossibile con profili misti), la quota combinata potrebbe raggiungere valori estremi che potrebbero essere interpretati dall'utente come promesse. Una nota di copy o un cap display (non algoritmico) potrebbe essere utile.

**9. `leagueCountryFlag` è `nullable().optional()` senza `.default(null)` nello schema.**

A differenza di `homeTeamLogo` e `awayTeamLogo`, `leagueCountryFlag` non ha `.default(null)`. Se il campo è assente nel JSON (non solo null), Zod restituirebbe `undefined`. Il TypeScript compilerebbe comunque (è `optional`), ma potrebbe causare comportamenti inconsistenti nella UI che si aspetta null.

---

### Miglioramenti consigliati

**A. Allineare il pre-filtro SQL al profilo "generico" reale o ampliare il pool.**

Opzione 1: aumentare `limit_count` default a 240 o passarlo sempre al massimo (240) per ridurre il rischio di escludere pick ottimali per singola. Opzione 2: sostituire il `quality_score` SQL con un calcolo multi-profilo che porta su il massimo tra i sei punteggi per ogni riga, avvicinandosi alla logica TypeScript. Opzione 3 (pragmatica): aggiungere un secondo ordinamento secondario per `odd desc` nel SQL, in modo che pick high-odd non affondino in fondo alla classifica per via della metrica singola.

**B. Aumentare `oddFit` a 0.10 e compensare riducendo `value` e `probability` proporzionalmente in tutti i profili.**

Questo darebbe finalmente effetto pratico al `targetOdd` che oggi è quasi ininfluente.

**C. Esporre una metrica di "degradazione qualità" per la singola.**

Calcolare e loggare (o esporre nel `WinAiSchedinaTicket`) il delta tra il `qualityScore` della pick selezionata e quello della miglior pick disponibile per profilo prima del build. Questo rende visibile quanto la singola abbia sofferto del build order, senza modificare la logica.

**D. Gestire il fallback di `resolveFamilyKey`.**

Distinguere tra `'unknown_market_<marketId>'` e `'unknown_market_null'` invece di collassare tutto su `'market'`.

**E. Tie-break su EV decrescente dopo il timestamp.**

```typescript
// dopo il confronto di score e timestamp
return (right.row.expectedValue ?? 0) - (left.row.expectedValue ?? 0);
```

---

### Test aggiuntivi suggeriti

| Test                                                                                      | Motivazione                                                                                 |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Pool da 20 pick → `singola` e `doppia` incomplete                                         | Verifica che il build order gestisce correttamente la scarsità senza eccezioni              |
| `confidenceScore: 86` (scala 100) vs `confidenceScore: 0.86` → stesso risultato           | Verifica la normalizzazione in entrambi i formati                                           |
| Pick con `kickoffAt: null` → inclusa correttamente                                        | `isFutureValuebet` restituisce `true` per kickoffAt null, testare che non causi regressioni |
| Pick con `modelProbability: null` → esclusa dal pool                                      | Caso limite già gestito ma non coperto da test esplicito                                    |
| Pool con `marketKey: null` e `marketLabel: null` → penalità famiglia non esplode          | Verifica il fallback `'market'` non penalizza correttamente                                 |
| Pool di 6 pick identici per fixture → `bomba` `insufficient`                              | Verifica che il vincolo anti-duplicato fixture dentro la schedina blocchi correttamente     |
| Doppia chiamata `buildWinAiSchedinaPage` con `nowMs` diverso → `candidatesCount` coerente | Test di regressione per il doppio calcolo                                                   |
| Pick con EV elevatissimo (>0.35) → `valueScore` clampato a 1.0                            | Verifica che la normalizzazione non inverta la classifica per outlier                       |

---

### Proposta di scoring migliorata (solo pesi)

Mantenendo la struttura attuale, una ricalibrazione dei pesi che dia più peso a `oddFit` e ridistribuisca:

```typescript
const PROFILES: Record<WinAiSchedinaKind, Profile> = {
  singola: {
    probability: 0.22,
    value: 0.34,
    edge: 0.17,
    confidence: 0.13,
    oddFit: 0.14,
    targetOdd: 2.45,
    oddSpread: 2.2,
  },
  doppia: {
    probability: 0.28,
    value: 0.25,
    edge: 0.15,
    confidence: 0.2,
    oddFit: 0.12,
    targetOdd: 1.85,
    oddSpread: 1.15,
  },
  tris: {
    probability: 0.31,
    value: 0.21,
    edge: 0.14,
    confidence: 0.22,
    oddFit: 0.12,
    targetOdd: 1.75,
    oddSpread: 1.0,
  },
  poker: {
    probability: 0.34,
    value: 0.17,
    edge: 0.13,
    confidence: 0.24,
    oddFit: 0.12,
    targetOdd: 1.68,
    oddSpread: 0.9,
  },
  multipla: {
    probability: 0.36,
    value: 0.13,
    edge: 0.12,
    confidence: 0.26,
    oddFit: 0.13,
    targetOdd: 1.62,
    oddSpread: 0.78,
  },
  bomba: {
    probability: 0.39,
    value: 0.09,
    edge: 0.11,
    confidence: 0.27,
    oddFit: 0.14,
    targetOdd: 1.55,
    oddSpread: 0.7,
  },
};
```

Il razionale: `oddFit` sale al 12-14% su tutti i profili, rendendo il targetOdd realmente discriminante; `value` e `probability` scendono proporzionalmente. La singola mantiene il primato sul value (0.34 > tutti gli altri), la bomba il primato sulla probabilità+confidence (0.66 combinati). I totali rimangono esattamente a 1.0.
