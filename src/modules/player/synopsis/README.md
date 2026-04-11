# Player Synopsis

Modulo della tab `player/synopsis`: overview del giocatore con cards stagionali, superpowers, field ratings e sezione Pro/Contro role-based.

## Cosa fa oggi

- `PlayerSynopsisTabScreen` compone i blocchi principali della panoramica.
- `usePlayerSynopsis(playerId, playerPositionName?, competitionScope?)` orchestri `overview`, `generalStats`, `seasonStats`, `sidelined`, `superpowers` e `position ratings`.
- `useProsCons` genera fino a `3 PRO` e `3 CONTRO`, un item per gruppo, con `evidence`, `confidence` e `meta.emptyReason`.
- `ProsCons` usa un layout mobile-first a due card verticali, con dettaglio espandibile e affordance/accessibilità esplicite.

## Dati usati

- Summary core: `player_stats_overview` e `player_general_stats`.
- Secondary blocks: `player_general_stats` per superpowers, `lineups` + `player_stats_match` per field ratings, `player_sidelined` per disponibilità.
- `getDetailedStats` resta disponibile come servizio esportato, ma non fa più parte del runtime della screen.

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
- Motore Pro/Contro: `./hooks/useProsCons.ts`
- UI Pro/Contro: `./components/ProsCons.tsx`
- Role mapping: `./utils/role.ts`
- Servizi summary: `./services/getOverviewStats.ts`, `./services/getGeneralStats.ts`, `./services/getSeasonStats.ts`

## Test utili

- `./__tests__/useProsCons.role.test.ts`
- `./__tests__/role.test.ts`
- `./__tests__/PlayerSynopsisTabScreen.test.tsx`
- `./__tests__/components.test.tsx`
