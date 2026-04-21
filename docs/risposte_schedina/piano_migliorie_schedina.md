# Piano migliorie Schedina WinAI

Data: 2026-04-21

Questo documento sintetizza le parti migliori e piu concrete emerse dalle 5 review LLM in `docs/risposte_schedina/`. Non e una lista di tutto cio che e stato suggerito: include solo interventi che hanno buon rapporto impatto/rischio, sono coerenti con i vincoli prodotto e possono essere implementati in modo verificabile in un thread separato.

## File da modificare

- `src/modules/homepage/winai/services/schedina.ts`
- `src/modules/homepage/winai/__tests__/schedina.test.ts`
- `src/modules/homepage/winai/constants/index.ts`
- `src/modules/homepage/winai/services/queries.ts`
- `src/modules/homepage/winai/__tests__/queries.test.ts`
- `supabase/migrations/20260420_0001_winai_schedina_candidates.sql`
- `src/types/supabase.ts`, solo se cambia la signature RPC

## Obiettivo prodotto da preservare

La schedina deve costruire sei profili:

- `singola`: 1 pick, piu orientata a EV/value standalone.
- `doppia`: 2 pick, profilo intermedio.
- `tris`: 3 pick, profilo intermedio.
- `poker`: 4 pick, profilo intermedio-prudente.
- `multipla`: 5 pick, profilo prudente.
- `bomba`: 6 pick, piu orientata a probabilita, confidence e quote moderate.

Vincoli hard da preservare:

- La stessa pick non deve essere riutilizzata globalmente tra schedine diverse.
- Dentro la stessa schedina non deve esserci piu di una pick dello stesso fixture.
- `bomba` deve avere 6 eventi quando il pool lo permette.
- Se il pool non basta, non bisogna rompere la regola di non riuso: i ticket non completi devono essere `insufficient`.

## Priorita 1 - Correggere starvation dei ticket insufficienti

### Problema

Oggi `buildWinAiSchedinaTickets` costruisce in ordine di scarsita:

`bomba -> multipla -> poker -> tris -> doppia -> singola`

Questo e corretto, ma c'e un problema: se un ticket grande non raggiunge `requiredLegs`, le pick parzialmente selezionate vengono comunque aggiunte a `usedIds`, `usedFixtureIds`, `usedLeagueIds` e `usedMarketFamilies`.

Esempio:

- Pool con 3 candidate valide.
- `bomba` prova a prendere 6 pick, ne trova 3 e resta `insufficient`.
- Quelle 3 pick vengono comunque bloccate globalmente.
- `tris`, che poteva essere pronto, non ha piu pick disponibili.

Questo peggiora l'esperienza in pool piccoli: un ticket rotto puo cannibalizzare ticket piu piccoli che sarebbero stati completi.

### Modifica da fare

In `src/modules/homepage/winai/services/schedina.ts`, nel loop di `buildWinAiSchedinaTickets`:

1. Se `selected.length < requiredLegs`, creare il ticket `insufficient` con array vuoto.
2. Non aggiornare nessun set globale per quel ticket.
3. Fare `continue` al ticket successivo.
4. Aggiornare `usedIds`, `usedFixtureIds`, `usedLeagueIds`, `usedMarketFamilies` solo quando il ticket e completo.

Forma logica desiderata:

```ts
if (selected.length < requiredLegs) {
  ticketsByKind.set(kind, buildTicketMetrics(kind, []));
  continue;
}

for (const candidate of selected) {
  usedIds.add(candidate.row.id);
  usedFixtureIds.add(candidate.row.fixtureId);
  if (candidate.row.leagueId !== null) usedLeagueIds.add(candidate.row.leagueId);
  usedMarketFamilies.add(candidate.familyKey);
}

ticketsByKind.set(kind, buildTicketMetrics(kind, selected));
```

Nota prodotto: con questa scelta, un ticket `insufficient` non mostra pick parziali. E preferibile rispetto a mostrare pick che poi vengono riusate in un ticket pronto, perche eviterebbe confusione visuale e manterrebbe piu pulita la promessa "zero riuso".

### Test da aggiungere

In `src/modules/homepage/winai/__tests__/schedina.test.ts` aggiungere:

- Pool con 3 candidate uniche e valide:
  - `bomba`, `multipla`, `poker` devono essere `insufficient` con `legs.length === 0`.
  - `tris` deve essere `ready` con 3 legs.
  - `doppia` e `singola` saranno `insufficient` se il `tris` ha consumato le 3 pick, coerentemente con l'ordine di scarsita.
- Pool con 7 candidate uniche e valide:
  - `bomba` deve essere `ready` con 6 legs.
  - i ticket intermedi incompleti non devono consumare la pick residua.
  - `singola` deve essere `ready` con 1 leg.

## Priorita 2 - Rafforzare diversificazione fixture cross-ticket con strategia a due passaggi

### Problema

Oggi lo stesso fixture e vietato solo dentro la stessa schedina. Tra schedine diverse c'e una penalita soft:

```ts
const globalFixturePenalty = input.usedFixtureIds.has(candidate.row.fixtureId) ? 0.09 : 0;
```

Questo puo ancora produrre ticket diversi dipendenti dallo stesso evento. Non e la stessa pick, ma lato utente resta una dipendenza forte: se quel match prende una direzione inattesa, piu schedine possono soffrire insieme.

### Modifica da fare

Non trasformare subito il vincolo in hard assoluto, perche in pool piccoli rischia di generare troppi `insufficient`. Implementare invece un two-pass:

1. Primo pass: prova a costruire ogni ticket evitando hard i fixture gia usati globalmente.
2. Se il ticket non si completa, riprova da zero con il comportamento attuale, cioe fixture gia usati permessi ma penalizzati.
3. Se anche il secondo pass non si completa, ticket `insufficient` vuoto e non consuma pick.

Implementazione suggerita:

- Aggiungere a `chooseBestCandidate` un parametro `fixtureReuseMode` oppure `allowUsedFixtureFallback`.
- Nel primo pass, se `usedFixtureIds.has(candidate.row.fixtureId)`, fare `continue`.
- Nel fallback, permettere il fixture gia usato ma mantenere la penalita `globalFixturePenalty`.

Pseudo-struttura:

```ts
function buildSelectionForKind(input: {
  candidates: Candidate[];
  kind: WinAiSchedinaKind;
  usedFixtureIds: Set<number>;
  usedIds: Set<string>;
  usedLeagueIds: Set<number>;
  usedMarketFamilies: Set<string>;
  avoidUsedFixtures: boolean;
}): Candidate[] {
  // loop while selected.length < requiredLegs
}

let selected = buildSelectionForKind({ ..., avoidUsedFixtures: true });
if (selected.length < requiredLegs) {
  selected = buildSelectionForKind({ ..., avoidUsedFixtures: false });
}
```

### Test da aggiungere

- Pool con abbastanza fixture indipendenti:
  - nessun `fixtureId` deve apparire in piu di un ticket pronto.
- Pool con fixture limitati ma molte pick diverse:
  - il sistema puo completare meno ticket oppure usare fallback, ma non deve mai riusare la stessa pick.
  - dentro ogni singolo ticket resta vietato duplicare lo stesso `fixtureId`.

## Priorita 3 - Aggiungere deduplica semantica della pick

### Problema

Il non-riuso globale oggi usa `row.id`. Se due righe diverse rappresentano di fatto la stessa scommessa, ma hanno ID diversi, il sistema potrebbe selezionarle in ticket diversi.

La chiave semantica puo essere costruita con campi gia presenti:

- `fixtureId`
- `marketKey` oppure `marketId`
- `selectionKey`
- `total`

### Modifica da fare

In `src/modules/homepage/winai/services/schedina.ts`:

1. Aggiungere una funzione:

```ts
function resolvePickKey(row: WinAiValuebetRow): string {
  const market = row.marketKey?.trim() || String(row.marketId ?? 'unknown_market');
  const total = row.total === null || row.total === undefined ? 'na' : String(row.total);
  return `${row.fixtureId}|${market}|${row.selectionKey}|${total}`.toLowerCase();
}
```

2. Aggiungere `pickKey` a `Candidate`.
3. Aggiungere `usedPickKeys = new Set<string>()`.
4. In `chooseBestCandidate`, saltare candidate con `usedPickKeys.has(candidate.pickKey)`.
5. Quando un ticket e completo, aggiungere anche `candidate.pickKey` ai set globali.

### Test da aggiungere

- Due candidate con `id` diverso ma stesso `fixtureId`, `marketKey`, `selectionKey` e `total`.
- Verificare che non possano essere usate entrambe globalmente.

## Priorita 4 - Rendere il pre-filtro SQL meno distorsivo per la singola

### Problema

La RPC `get_winai_schedina_candidates` filtra bene l'eleggibilita, ma poi ordina con un `quality_score` unico che usa target quota `1.7`. Questo ranking e piu vicino a un profilo medio-prudente che alla `singola`.

Rischio: una pick perfetta per la singola, con quota piu alta e grande EV, puo finire fuori dai primi 160 e non arrivare mai al selettore TypeScript.

### Modifica da fare

Intervento pragmatico consigliato:

1. Portare il limite effettivo a 240:
   - `WINAI_SCHEDINA_CANDIDATE_LIMIT = 240`
   - default RPC `limit_count integer default 240`
   - clamp SQL `coalesce(limit_count, 240)` e max almeno `240`
2. Modificare il `quality_score` SQL per non avere un solo `oddFit` target 1.7.

Opzione consigliata per SQL: calcolare un ranking multi-profilo semplificato e ordinare per il massimo tra:

- profilo singola/value
- profilo accumulator/bomba
- profilo generico

Pseudo-formula:

```sql
greatest(
  -- singola-like: protegge EV e quote piu alte
  0.28 * probability +
  0.38 * ev_norm +
  0.20 * confidence +
  0.14 * odd_fit(odd, 2.45, 2.20),

  -- bomba-like: protegge stabilita
  0.49 * probability +
  0.10 * ev_norm +
  0.33 * confidence +
  0.08 * odd_fit(odd, 1.55, 0.70),

  -- generic fallback: evita di perdere edge pulito
  0.34 * probability +
  0.24 * ev_norm +
  0.18 * edge_norm +
  0.24 * confidence
) as quality_score
```

Nel SQL attuale:

- `probability` corrisponde a `eligible."modelProbability"`.
- `ev_norm` corrisponde a `greatest(0::numeric, least(1::numeric, eligible."expectedValue" / 0.35))`.
- `edge_norm` corrisponde a `greatest(0::numeric, least(1::numeric, eligible.edge / 0.18))`.
- `confidence` corrisponde a `eligible.normalized_confidence`.
- `odd_fit(odd, target, spread)` e la formula attuale ripetuta con target/spread diversi.

Nota: la RPC deve restare un read model di candidate, non deve sostituire il selettore TS. Lo scopo e non escludere troppo presto pick che sono ottime per uno specifico profilo.

### Test da aggiornare

In `src/modules/homepage/winai/__tests__/queries.test.ts`:

- aggiornare l'aspettativa della fetch schedina da `limit_count: 160` o `12` se presente a quanto richiesto nel test.
- aggiungere o aggiornare test per verificare che `fetchWinAiSchedinaPage` chiami la RPC dedicata con il nuovo default quando non viene passato `limit`.

## Priorita 5 - Ridurre doppio conteggio EV/edge nello scoring TypeScript

### Problema

EV ed edge sono segnali fortemente correlati. Se entrambi vengono derivati da `modelProbability` e `odd`, la formula sembra usare due segnali indipendenti ma in parte conta due volte la stessa informazione.

Questo pesa soprattutto sulla `singola`, dove `value + edge` vale oggi `0.56`.

### Modifica da fare

Rendere EV il segnale value primario e usare edge come tie-break, non come componente pesata principale.

Implementazione consigliata:

1. Rimuovere `edge` da `Profile`, oppure mantenerlo solo temporaneamente a `0` per una transizione semplice.
2. Aggiornare i pesi base cosi:

```ts
const PROFILES: Record<WinAiSchedinaKind, Profile> = {
  singola: {
    probability: 0.28,
    value: 0.38,
    confidence: 0.2,
    oddFit: 0.14,
    targetOdd: 2.45,
    oddSpread: 2.2,
  },
  doppia: {
    probability: 0.35,
    value: 0.28,
    confidence: 0.25,
    oddFit: 0.12,
    targetOdd: 1.85,
    oddSpread: 1.15,
  },
  tris: {
    probability: 0.39,
    value: 0.22,
    confidence: 0.28,
    oddFit: 0.11,
    targetOdd: 1.75,
    oddSpread: 1.0,
  },
  poker: {
    probability: 0.42,
    value: 0.18,
    confidence: 0.3,
    oddFit: 0.1,
    targetOdd: 1.68,
    oddSpread: 0.9,
  },
  multipla: {
    probability: 0.45,
    value: 0.14,
    confidence: 0.32,
    oddFit: 0.09,
    targetOdd: 1.62,
    oddSpread: 0.78,
  },
  bomba: {
    probability: 0.49,
    value: 0.1,
    confidence: 0.33,
    oddFit: 0.08,
    targetOdd: 1.55,
    oddSpread: 0.7,
  },
};
```

3. Lo score base diventa:

```ts
profile.probability * probability +
  profile.value * valueScore +
  profile.confidence * confidence +
  profile.oddFit * resolveOddFit(row.odd as number, profile);
```

4. Tenere `candidate.edge` per:
   - `averageEdge` del ticket.
   - tie-break nei casi di score molto vicino.

### Tie-break da aggiungere

In `chooseBestCandidate`, se due score sono uguali o quasi uguali, usare un tie-break coerente con il profilo:

- `singola`: EV desc, edge desc, probability desc, confidence desc.
- `bomba` e `multipla`: probability desc, confidence desc, oddFit desc, EV desc.
- `doppia`, `tris`, `poker`: confidence desc, probability desc, EV desc, edge desc.
- ultimo fallback stabile: timestamp piu vicino, poi `row.id`.

Usare una epsilon, per esempio:

```ts
const SCORE_EPSILON = 0.000001;
```

Nota: non serve fare `clamp` dello score dopo le penalita. Se due candidate finiscono sotto zero, il ranking relativo resta comunque informativo. Clamparlo a zero potrebbe appiattire troppo i confronti.

### Test da aggiornare

- Aggiornare il test "bomba stabile / singola value" se i pesi cambiano.
- Aggiungere un test con due pick a score quasi uguale:
  - per `singola` deve vincere quella con EV/edge migliore.
  - per `bomba` deve vincere quella con probability/confidence migliore.

## Priorita 6 - Migliorare `resolveFamilyKey` per dati market mancanti

### Problema

Oggi, se `marketKey`, `marketLabel` e `marketId` mancano, la family diventa sempre `market`. Questo fa sembrare tutte le pick senza metadata come appartenenti alla stessa famiglia e puo introdurre penalita artificiali.

### Modifica da fare

Rendere il fallback piu specifico:

```ts
function resolveFamilyKey(row: WinAiValuebetRow): string {
  const raw =
    row.marketKey?.trim() ||
    row.marketLabel?.trim() ||
    (row.marketId !== null ? `market_${row.marketId}` : null) ||
    `unknown_market_${row.fixtureId}_${row.selectionKey}_${row.total ?? 'na'}`;

  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}
```

### Test da aggiungere

- Pool con piu candidate senza `marketKey`, `marketLabel`, `marketId`.
- Verificare che non vengano penalizzate tutte come stessa family indistinta.

## Priorita 7 - Evitare doppio calcolo dei candidati

### Problema

`buildWinAiSchedinaPage` chiama `buildWinAiSchedinaTickets`, che costruisce le candidate, e poi richiama `buildCandidate` su tutte le righe solo per `candidatesCount`.

Non e un bug grave, ma e fragile e ridondante.

### Modifica da fare

Estrarre un helper:

```ts
function buildWinAiSchedinaCandidates(rows: WinAiValuebetRow[], nowMs: number): Candidate[] {
  return rows
    .map((row) => buildCandidate(row, nowMs))
    .filter((candidate): candidate is Candidate => candidate !== null)
    .sort(...);
}
```

Poi:

- `buildWinAiSchedinaTickets` puo accettare righe e costruire candidate tramite helper.
- Oppure aggiungere una funzione interna `buildTicketsFromCandidates(candidates)`.
- `buildWinAiSchedinaPage` usa lo stesso array candidate sia per ticket sia per `candidatesCount`.

Risultato:

```ts
const candidates = buildWinAiSchedinaCandidates(rows, nowMs);
const tickets = buildWinAiSchedinaTicketsFromCandidates(candidates);
return WinAiSchedinaPageSchema.parse({ tickets, candidatesCount: candidates.length });
```

## Modifiche da NON fare ora

Queste idee sono interessanti ma non consigliate nel prossimo intervento:

- Normalizzazione dinamica percentile-based di EV/edge: sensata nel lungo periodo, ma richiede osservabilita e dati reali prima di tararla.
- Penalita dinamiche per league/family: rischio di complessita prematura.
- Metriche di liquidita o popolarita mercato: non risultano disponibili nei tipi allegati.
- Cap display della quota combinata: prima va visto il comportamento reale sui dati.
- Riscrivere il greedy in ottimizzatore globale: possibile in futuro, ma oggi il greedy con rollback, dedup e two-pass fixture e sufficiente.

## Validazioni richieste

Dopo l'implementazione:

```bash
npx jest --config jest.config.cjs --runInBand src/modules/homepage/winai/__tests__
npx tsc -p tsconfig.module-homepage-winai.json --noEmit
npx eslint src/modules/homepage/winai/services/schedina.ts src/modules/homepage/winai/__tests__/schedina.test.ts src/modules/homepage/winai/services/queries.ts src/modules/homepage/winai/__tests__/queries.test.ts
```

Se vengono modificati JSON/i18n o SQL, far passare anche il pre-commit oppure almeno:

```bash
npx prettier --check src/modules/homepage/winai supabase/migrations/20260420_0001_winai_schedina_candidates.sql
```

## Ordine consigliato di implementazione

1. Aggiungere i test nuovi che falliscono sul comportamento attuale.
2. Correggere starvation dei ticket insufficienti.
3. Aggiungere deduplica semantica della pick.
4. Implementare two-pass fixture cross-ticket.
5. Aggiornare scoring TS riducendo il doppio conteggio EV/edge e aggiungendo tie-break.
6. Aggiornare RPC SQL e limite candidate.
7. Rifinire `resolveFamilyKey`.
8. Eliminare doppio calcolo candidate.
9. Eseguire validazioni complete.
