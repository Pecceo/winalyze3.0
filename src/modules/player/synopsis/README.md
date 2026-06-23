# Player Synopsis

Modulo della tab `player/synopsis`: overview del giocatore con look "scheda giocatore" (bold/sportivo). Tutte le sezioni condividono il sistema di card `SynopsisCard` (header con icona accentata + eyebrow) e la palette voto centralizzata.

## Cosa fa oggi

- `PlayerSynopsisTabScreen` compone i blocchi principali della panoramica (ogni sezione è una card self-contained).
- `usePlayerSynopsis(playerId, playerPositionName?, competitionScope?)` orchestra `overview`, `generalStats`, `seasonStats`, `sidelined`, `superpowers` e `position ratings`.
- `SeasonSummaryCard` è l'hero stagione: anello del voto medio (`RatingRing`) colorato dalla fascia (`getRatingTier`/`getRatingColor`) + tag qualitativo, 3 stat tile grandi (outfield/portiere) e striscia secondaria (titolare/minuti/cartellini).
- `SuperpowersList` mostra i piazzamenti con badge-medaglia (oro/argento/bronzo) + pill "in Europa", consumando item strutturati `SuperpowerItem[]`.
- `PositionRatingsField` rende il campo con turf, marker `voto + gare`, evidenzia la posizione più giocata e mostra una legenda colore→qualità.
- `useProsCons` genera fino a `3 PRO` e `3 CONTRO`, un item per gruppo, con `evidence`, `confidence` e `meta.emptyReason`.
- `ProsCons` usa due card colorate (forza/crescita) con dot di confidenza (senza testo) e dettaglio espandibile.

## Dati usati

- Summary core: `player_stats_overview` e `player_general_stats`.
- Secondary blocks: `player_general_stats` per superpowers, `lineups` + `player_stats_match` per field ratings, `player_sidelined` per disponibilità.
- `getDetailedStats` resta disponibile come servizio esportato, ma non fa più parte del runtime della screen.
- `getSuperpowers` ritorna `SuperpowerItem[]` (`{ metricKey, statLabel, leagueRank, leagueName, euroRank }`): la composizione della frase è demandata alla UI.

## Contratti principali

- `usePlayerSynopsis` restituisce:

```ts
const {
  overview,
  generalStats,
  seasonStats,
  sidelined,
  ratings,
  superpowers,
  prosCons,
  loading,
  error,
} = usePlayerSynopsis(playerId, playerPositionName, competitionScope);
```

- `ProsCons` usa:

```ts
type ProConItem = {
  id: string;
  title: string;
  description: string;
  evidence: string;
  confidence: 'low' | 'medium' | 'high';
  group: string;
};

type ProsCons = {
  pros: ProConItem[];
  cons: ProConItem[];
  meta: {
    emptyReason?: 'insufficient_sample' | 'role_unmapped' | 'no_signal';
    matches: number;
    minutesAvg: number | null;
  };
};
```

## UX / Stato pagina

- Il gating globale della screen riguarda solo il summary core.
- Errori o loading di `superpowers`, `ratings` e `prosCons` degradano localmente senza bloccare tutta la pagina.
- `normalizeSynopsisRole` centralizza il mapping ruolo (`Attacker -> FWD` incluso).

## File chiave

- Screen: `./screens/PlayerSynopsisTabScreen.tsx`
- Hook orchestratore: `./hooks/usePlayerSynopsis.ts`
- Sistema card condiviso: `./components/SynopsisCard.tsx`
- Hero stagione + anello voto: `./components/SeasonSummaryCard.tsx`, `./components/RatingRing.tsx`
- Motore Pro/Contro: `./hooks/useProsCons.ts` · UI: `./components/ProsCons.tsx`
- Fasce voto / helper colore: `./utils/rating.ts`, `./utils/field.ts`, `./utils/color.ts`
- Role mapping: `./utils/role.ts`
- Servizi summary: `./services/getOverviewStats.ts`, `./services/getGeneralStats.ts`, `./services/getSeasonStats.ts`

## Test utili

- `./__tests__/useProsCons.role.test.ts`
- `./__tests__/role.test.ts`
- `./__tests__/PlayerSynopsisTabScreen.test.tsx`
- `./__tests__/components.test.tsx`
