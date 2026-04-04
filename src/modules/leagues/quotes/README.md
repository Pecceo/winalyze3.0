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

Dopo la selezione del mercato, la screen rende la lista quote ordinata per valore e una CTA di reset per cancellare la sessione locale.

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

## UI attiva

La superficie runtime del modulo comprende:

- `QuotesScreen`
- `SelectionCard`
- `MatchList`
- `CategoryPicker`
- `MarketList`
- `OddsList`
- `LoadingState`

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
