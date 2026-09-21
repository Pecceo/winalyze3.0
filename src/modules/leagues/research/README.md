# Leagues · Research (Ricerca) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/leagues/research`
**Scopo:** trovare i giocatori **"in ritardo"** su un evento (gol, cartellino, tiro, tiro in porta, tackle) per una lega: si sceglie una **categoria** + **posizione** + soglie via **slider**, e i risultati sono **card verticali** con il ritardo (partite + minuti senza l'evento), il **volume medio** della categoria, un badge di **pressione** e la **prossima/ultima partita**. Strumento pensato per le prop bet ("marcatore atteso", "ammonito", ecc.).

Cosa offre, in breve:

- Una screen pronta: `ResearchScreen` (unico export pubblico del modulo).
- Un hook `useResearchPlayers(filters)` (TanStack Query) sulla RPC `search_research_players`.
- Servizi con validazione **Zod**, mapping raw→domain, **dedup per giocatore**, abort.
- UI premium: pannello filtri (categorie a chip, posizione a pill, slider) + `ResearchResultCard` (FlatList).
- 3 modali di dettaglio: azioni ultima partita, statistiche partita, statistiche stagionali.
- i18n locale (namespace `leagues.research`) in 6 lingue.

## 2) Categorie

| Categoria | Evento mancante | Volume medio (soglia) |
| --------- | --------------- | --------------------- |
| Inceppato | gol             | tiri in porta         |
| Graziato  | cartellino      | falli commessi        |
| Spento    | tiro            | tiri                  |
| Impreciso | tiro in porta   | tiri in porta         |
| Morbido   | tackle          | tackle                |

Ogni categoria filtra i giocatori che non producono l'evento da almeno N partite pur avendo un volume medio ≥ soglia: sono i candidati "attesi" per sbloccarsi.

## 3) Architettura interna

### `screens/ResearchScreen.tsx`

Orchestra i filtri e i risultati. Pannello filtri come `ListHeaderComponent` di una `FlatList`; i risultati sono card. Gestisce stato (categoria/posizione/slider), snapshot di ricerca, e le 3 modali. Tracking `Leagues.Research.Opened`, `.Search.Success`, `.Navigate.Match`, `.Open.SeasonStats`, `.Open.MatchStats`.

### `components/`

- `ResearchResultCard.tsx` — card candidato: header giocatore + badge pressione, blocco leggibile
  squadra attuale/precedente, ritardo stagionale, chip volume medio trasparente, righe
  prossima/ultimo evento con avversaria e data, bottone Stats stagione.
- `FilterSlider.tsx` — slider con snapping e feedback live.
- `LastMatchActionsModal`, `ResearchPlayerMatchStatsModal`, `ResearchSeasonStatsModal` — modali
  di dettaglio (riusano `@/modules/player/statistics`); il modal stagionale separa il backdrop
  dalla card per lasciare lo scroll verticale alla tabella.

### `hooks/useResearchPlayers.ts`

`useQuery` abilitato solo con `filters` presenti (dopo la ricerca). `staleTime` 5 min.

### `services/`

- `queries.ts` — `searchResearchPlayers(filters)` → RPC `search_research_players`;
  `mapResearchRpcRows` valida (Zod), mappa squadra attuale/precedente/storico e conserva la prima
  riga canonica se il backend viola accidentalmente l'unicità per `player_id`.
- `queryKeys.ts` — factory `researchKeys`.

### `utils/`

- `pressure.ts` — `pressureScore(delayMatches, categoryAverage)` (ritardo pesato per il volume) + `pressureTier(score, maxScore)` relativo (alta/media/bassa) + `maxPressureScore`.
- `categoryMeta.ts` — etichette evento/volume per categoria (chiavi i18n).
- `formatters.ts` — `formatMatchDate` + `toShortDate` ("24/08").

### `types/index.ts`

`ResearchCategory`, `ResearchPosition`, `ResearchFilters`, `ResearchTeam/Match/Player/Result`.

### `i18n/`

`register.ts` (namespace `leagues.research`, helper `lr`) + bundle 6 lingue. Chiavi: `categories.*`, `filters.*`, `description*`, `position.*`, `units.*`, `match.*`, `event.*`, `volume.*`, `pressure.*`, `withoutPrefix`, `mediaPrefix`, `actions.*`, `modals.*`.

## 4) Flusso dati

```
UI (ResearchScreen: categoria + posizione + slider → snapshot)
→ Hook (useResearchPlayers, enabled dopo la ricerca)
→ Service (searchResearchPlayers → RPC search_research_players)
→ Zod + mapResearchRpcRows (dedup per giocatore + ordinamento per ritardo)
→ utils/pressure (tier) + categoryMeta (evento/volume)
→ UI (FlatList di ResearchResultCard)
```

Il `seasonId` è passato alla RPC e ogni giocatore viene aggregato sull'intera stagione selezionata:
un trasferimento non azzera presenze, medie, minuti o serie senza evento. Il cambio stagione
azzera lo snapshot della ricerca. La RPC restituisce una sola riga per giocatore, lo storico club
e la squadra specifica dell'ultimo evento.

## 5) Convenzioni & comandi

- Colori solo da `useAppTheme`; stili via oggetto tipizzato in `useMemo` (esente da `no-unused-styles`).
- `npm run module:lint | typecheck | test | verify -- leagues-research`.

### File map

| File                                  | Ruolo                                                           |
| ------------------------------------- | --------------------------------------------------------------- |
| `./index.ts`                          | API pubblica (`ResearchScreen`)                                 |
| `./screens/ResearchScreen.tsx`        | Filtri + FlatList risultati + modali                            |
| `./components/ResearchResultCard.tsx` | Card candidato (ritardo, volume, pressione, partite)            |
| `./components/FilterSlider.tsx`       | Slider filtri                                                   |
| `./components/*Modal.tsx`             | Modali dettaglio                                                |
| `./hooks/useResearchPlayers.ts`       | Query RPC                                                       |
| `./services/queries.ts`               | RPC + Zod + dedup + mapping                                     |
| `./services/queryKeys.ts`             | Query keys                                                      |
| `./utils/pressure.ts`                 | Modello pressione                                               |
| `./utils/categoryMeta.ts`             | Meta evento/volume per categoria                                |
| `./utils/formatters.ts`               | Formattazione date                                              |
| `./types/index.ts`                    | Tipi dominio                                                    |
| `./i18n/*`                            | Bundle i18n (6 lingue) + `lr`                                   |
| `./__tests__/*`                       | Test (screen/queries/pressure/hook/formatters/queryKeys/slider) |
