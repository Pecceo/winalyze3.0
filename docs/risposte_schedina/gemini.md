Ecco l'analisi dettagliata della logica di costruzione della Schedina WinAI, valutata sotto le lenti di prodotto, algoritmi e solidità del codice.

### Verdetto Sintetico

L'architettura del selettore è **brillante e ben strutturata**. L'idea di assegnare "profili" (pesi e _target odds_ specifici) a ciascun tipo di ticket e di utilizzare un approccio _greedy_ inverso (partendo dalla Bomba) garantisce che ogni schedina abbia un'identità chiara. Il sistema di penalità _soft_ per la diversificazione è un tocco da vero analista.
Tuttavia, è presente **un difetto logico critico (Starvation Bug)** nella gestione dei pool ridotti, oltre a un potenziale collo di bottiglia nel raccordo tra il database (SQL) e il motore TypeScript.

---

### Punti Forti (Cosa funziona benissimo)

1. **Identità dei Ticket (Profiling):** I pesi in `PROFILES` sono ingegnerizzati perfettamente. La _Singola_ cerca il puro valore atteso (EV peso 0.38) su quote alte (2.45), mentre la _Bomba_ agisce da accumulatore prudente, massimizzando la probabilità del modello (peso 0.44) su quote stabili (1.55). Questo rispetta la reale natura del betting di valore.
2. **Build Order Strategico:** Costruire prima la _Bomba_ (`WINAI_SCHEDINA_BUILD_ORDER`) è corretto. Essendo il ticket più affamato di eventi (6) e richiedendo le pick più "sicure", deve avere la prima scelta. Se costruissimo prima la singola, questa potrebbe "rubare" l'ancora di stabilità della Bomba.
3. **Penalità Matematiche (Soft Penalties):** Invece di bloccare rigidamente le leghe o le famiglie di mercati, il sistema sottrae decimi di punto (es. `-0.055` per la lega locale, `-0.09` per il fixture globale). Questo garantisce varietà visiva senza scartare forzatamente una stima eccezionale solo perché appartiene alla stessa lega di un'altra.
4. **Normalizzazione Sicura:** Ottimo il `clamp(value / 0.35)` per l'EV. Previene che bug del modello predittivo (es. un EV calcolato erroneamente al 200%) distruggano l'equilibrio dello scoring, confinando i valori tra 0 e 1.

---

### Rischi e Bug Potenziali (In ordine di severità)

#### 1. CRITICO: Il "Starvation Bug" sui pool ridotti (`schedina.ts`)

Attualmente, se il pool contiene solo 3 pick valide, il ciclo inizia dalla _Bomba_ (che richiede 6 leg). Ne trova 3, poi il selettore restituisce `null`. Il ciclo `while` si interrompe.
**Il problema:** Le 3 pick trovate vengono comunque aggiunte a `usedIds` e inserite in una Bomba in stato `insufficient`. Quando l'algoritmo passa al _Tris_ o alla _Singola_, il pool è vuoto.
**Risultato UX:** L'utente si ritroverà con una Bomba rotta (3/6) e **nessuna Singola**, sebbene avessimo materiale perfetto per un Tris e tre Singole. Il ticket più grande "mangia" le pick di quelli piccoli senza completarsi.

#### 2. ALTO: Disallineamento tra SQL e TypeScript (Collo di bottiglia)

Nel file SQL `20260420_0001_winai_schedina_candidates.sql`, la query limita a 160 candidati pre-ordinandoli con una formula di `quality_score` hardcodata che punta a una quota ideale di `1.7`.
**Il problema:** Se ci sono 10.000 valuebet a sistema, una potenziale "Singola" d'oro (Quota 2.50, ottimo EV) riceverà uno score SQL basso a causa della penalità sull'odd (1.7) e potrebbe finire oltre la 160esima posizione. Il motore in TypeScript non la riceverà mai, fallendo nel costruire la Singola perfetta.

#### 3. MEDIO: Regola "Zero Riuso Globale" troppo rigida

Il vincolo che impedisce a una pick di essere in più schedine (`if (input.usedIds.has(candidate.row.id)) continue;`) è ottimo per la varietà, ma costringe l'utente a guardare la "quinta miglior scelta" per la sua Singola se le prime quattro sono finite nella Bomba o nel Poker.

---

### Miglioramenti Consigliati

1. **Risolvere lo Starvation Bug (Rollback delle pick):**
   Se un ticket non raggiunge il numero di `requiredLegs`, non deve bloccare le pick. Le selezioni vanno scartate e rilasciate nel pool globale per i ticket successivi. _(Vedi proposta di codice in basso)_.
2. **Ammorbidire il filtro SQL:**
   Rimuovere la penalità di `odd_fit` dalla query SQL. L'ordinamento del database dovrebbe limitarsi a portare in superficie le stime con il miglior mix assoluto di EV, Edge e Probabilità:
   $Score = (0.40 \times Prob) + (0.30 \times EV_{norm}) + (0.30 \times Edge_{norm})$
   Lascia che sia il TypeScript a filtrare per `odd_fit` nei profili specifici.
3. **Soglie di Normalizzazione Dinamiche:**
   Oggi l'EV è diviso per `0.35` e l'Edge per `0.18`. Sarebbe ideale che questi valori massimi fossero passati come parametri dalle metriche globali (es. il 95° percentile storico), per adattarsi all'evoluzione del mercato nel 2026.

---

### Test Aggiuntivi Suggeriti (`schedina.test.ts`)

Aggiungerei due scenari di test critici:

- **Test Pool Ridotto:** `it('releases picks to smaller tickets if a larger ticket cannot be completed')`. Creare un pool di sole 4 pick valide. Verificare che la Bomba e la Multipla risultino `insufficient` con `legs.length === 0`, mentre il Poker o la Singola risultino `ready` e contengano le pick.
- **Test Resilienza Dati:** Fornire un `oddSpread: 0` in un profilo mockato per verificare che `resolveOddFit` non generi un `NaN` (divisione per zero), magari aggiungendo un fallback `Math.max(0.01, profile.oddSpread)`.

---

### Proposta di Scoring Migliorata (Fix TS)

Ecco la modifica necessaria in `buildWinAiSchedinaTickets` (file `schedina.ts`) per risolvere il problema principale della "starvation":

```typescript
for (const kind of WINAI_SCHEDINA_BUILD_ORDER) {
  const selected: Candidate[] = [];
  const requiredLegs = WINAI_SCHEDINA_LEG_COUNTS[kind];

  while (selected.length < requiredLegs) {
    const next = chooseBestCandidate({
      // ... stessi parametri ...
    });
    if (!next) break;
    selected.push(next);
  }

  // FIX: Se non completiamo il ticket, abortiamo la costruzione di questo specifico
  // ticket e NON aggiungiamo le pick ai set "used" globali, lasciandole a disposizione.
  if (selected.length < requiredLegs) {
    ticketsByKind.set(kind, buildTicketMetrics(kind, [])); // Passiamo array vuoto
    continue; // Saltiamo la registrazione nei set 'used'
  }

  // Se il ticket è completo, "lockiamo" le pick
  for (const candidate of selected) {
    usedIds.add(candidate.row.id);
    usedFixtureIds.add(candidate.row.fixtureId);
    if (candidate.row.leagueId !== null) usedLeagueIds.add(candidate.row.leagueId);
    usedMarketFamilies.add(candidate.familyKey);
  }

  ticketsByKind.set(kind, buildTicketMetrics(kind, selected));
}
```

Con questa semplice modifica, il sistema garantisce sempre l'estrazione del massimo valore possibile dalla pagina, proteggendo le schedine minori (singole/doppie) quando il mercato non offre sufficienti opportunità di qualità per una multipla lunga.
