# Leagues · Quotes

**Modulo:** `src/modules/leagues/quotes`  
**Scopo:** percorso runtime release per la tab Quotes della lega: selezione progressiva a 3 card (`match -> category -> market`) e visualizzazione delle quote disponibili per il mercato scelto.

## API pubblica

Entry point `./index.ts`:

- `QuotesScreen`
- `QuotesComponents`
- `QuotesHooks`
- `QuotesServices`

Import tipico:

```tsx
import { QuotesScreen } from '@/modules/leagues/quotes';

export function LeagueTabQuotes({ leagueId }: { leagueId: string }) {
  return <QuotesScreen leagueId={leagueId} />;
}
```

## Runtime flow

La screen release usa solo tre card:

1. **Match**: carica le prossime partite della lega che hanno quote disponibili.
2. **Category**: permette di scegliere il contesto (`Partita`, `Squadra`, `Giocatore`).
3. **Market**: mostra i mercati compatibili con la categoria selezionata.

Dopo la selezione del mercato, la screen rende le quote **normalizzate in outcome coerenti tra bookmaker** (vedi sotto) e una CTA di reset per cancellare la sessione locale.

Quando la stagione è conclusa il flusso è terminale: vengono disabilitate le query di match,
mercati e quote e viene mostrato soltanto il messaggio “Stagione conclusa”, senza card di
selezione, reset o CTA di retry.

## Stato & persistenza

`useQuotesFlow` gestisce il flusso a 3 card:

- tiene lo stato di `match`, `category`, `market` e della card attiva;
- resetta `market` quando cambiano match o categoria;
- impedisce l’apertura di card non ancora sbloccate;
- opzionalmente salva e ricarica la sessione via AsyncStorage con chiave `leagues.quotes.flow.v2:<leagueId>`;
- sanitizza lo stato idratato quando match o mercati non sono più disponibili.

## Data fetching

La screen usa TanStack Query con chiavi in `services/queryKeys.ts`:

- `getUpcomingMatchesForNextRound(leagueId)` per le partite aperte con quote disponibili;
- `getMarketsForFixtureByCategory(fixtureId, category)` per i mercati compatibili;
- `getOddsForFixtureMarket(fixtureId, marketId)` per le quote effettive del mercato scelto.

Le query validano i payload con Zod, tracciano success/error/empty e falliscono esplicitamente sugli ID non numerici invece di degradare a falsi stati vuoti.

## Normalizzazione quote (`utils/outcomeModel.ts`)

Il DB `premium_odds` espone lo stesso mercato con **formati eterogenei** a seconda del bookmaker:

- `label` è **sempre presente** → è l'unica chiave di outcome affidabile.
- `name` è **inaffidabile**: a volte è `null` (es. bet365 sui mercati standard), a volte contiene la linea (`"2.5"`), a volte il **nome del giocatore** (mercati marcatori/ammoniti/tiri).
- `sort_order` è presente ma con **offset diversi per bookmaker** (es. bet365 parte da `0`, gli altri da `1`).
- La linea vive su `total` (over/under) o `handicap`; per l'UI è unificata in `line`.

`buildOutcomeView({ marketId, category, rows })` neutralizza tutto questo:

1. **Classifica il mercato** (`over_under` / `handicap` / `player` / `binary` / `ternary` / `correct_score` / `generic`) dai dati reali + categoria.
2. **Raggruppa gli outcome per `label` normalizzata** (o per nome giocatore nei mercati player): così l'offset di `sort_order` e i `name` nulli **non influiscono** — niente più hack hardcoded per bookmaker.
3. **Estrae le linee** (`total`/`handicap`) e sceglie la **linea principale** (la più liquida = più bookmaker).
4. **Ordina** con precedenza canonica (`1<X<2`, `Over<Under`, `Sì<No`) e fallback sul rank relativo di `sort_order`.
5. **Confronta i bookmaker** per outcome (miglior quota + tutte le altre) e calcola il **value edge** (quota migliore vs consenso mediano) per marcare il **miglior valore**.

I mercati giocatore (`name` = giocatore) sono resi come lista con ricerca invece che come card, evitando il collasso errato per `sort_order`.

## UI attiva

La superficie runtime del modulo comprende:

- `QuotesScreen` — orchestrazione flusso 3-card + vista quote.
- `SelectionCard` — card di step (attivo/completato/bloccato) con stato e chevron.
- `MatchList` / `CategoryPicker` / `MarketList` — selezione premium (card, tile icona, chevron).
- `OddsList` — container market-aware: sceglie card outcome o lista giocatori.
- `LineChips` — selettore linea (over/under, handicap, corner).
- `OutcomeCard` — outcome singolo: notazione, quota migliore, confronto book espandibile, badge valore.
- `PlayerOddsList` — mercati giocatore con ricerca.
- `LoadingState`.

Il vecchio wizard a 7 step non fa più parte del percorso release del modulo.

## Test & comandi

Script modulari:

- `npm run module:lint -- leagues-quotes`
- `npm run module:typecheck -- leagues-quotes`
- `npm run module:test -- leagues-quotes`
- `npm run module:verify -- leagues-quotes`

La copertura rimasta è centrata sul runtime attivo: hook `useQuotesFlow`, integrazione `QuotesScreen`, query services, componenti attivi e utility ancora usate dalla screen.

## Note

- `leagueId`, `fixtureId` e `marketId` devono essere numerici.
- Il modulo non gestisce il routing: viene montato dalla route leagues dedicata dentro un `QueryClientProvider` già configurato a livello app.
