# Match · Completed · Ball Coordinates — Shot map (Expo/React Native + TypeScript)

## TL;DR

Modulo **shot map** per una partita conclusa: visualizza i tiri di una squadra su **due viste** — mappa **campo** (origine tiro) e vista **porta** (dove il tiro entra nello specchio) — con **xG** come metrica portante, sintesi per squadra, filtro Casa/Trasferta e dettaglio tiro.

Entry point pubblico: `MatchBallCoordinatesTabScreen` (barrel `./index.ts`).

## Dati (tabella Supabase `ballcoordinates`)

Colonne usate:

- **Origine tiro:** `playercoordinates_x` (distanza dalla porta, ~0–90; 0 = linea di porta), `playercoordinates_y` (larghezza 0–100; 50 = centro).
- **Specchio porta:** `goalmouthcoordinates_y` (larghezza; limiti interni **≈ 45.2 / 54.8**), `goalmouthcoordinates_z` (altezza; 0 = terra, limite interno traversa **≈ 38**). La proiezione fotografica è calibrata sull'intervallo simmetrico derivato dalle mediane reali del centro palla negli eventi `post` (44.65 / 55.35 e z 39.2), senza snapping per esito. `goalmouthcoordinates_x` è sempre 0 (ignorato).
- **Metriche:** `xg`, `xgot` (numeric, presenti ~99.7%), `is_goal` (boolean, coincide con `shottype='goal'`).
- **Classificazione:** `shottype` (5 valori: `goal`, `save`, `miss`, `block`, `post`), `situation` (8: `assisted`, `regular`, `corner`, `fast-break`, `set-piece`, `throw-in-set-piece`, `free-kick`, `penalty`), `bodypart` (`right-foot`, `left-foot`, `head`, `other`), `goalmouth_location` (es. `low-centre`, `high-left`).
- **Contesto:** `time` (minuto), join `player` (display_name, jersey) e `team` (name, logo).

I range/pali/traversa sono **verificati sui dati reali** e centralizzati come costanti in `utils/field.ts`.

## Architettura

- `services/getBallCoordinates.ts` — fetch Supabase (probe tabella mancante, timeout/retry) + validazione Zod.
- `services/schemas.ts` — schema Zod tollerante (numeri come stringa, campi opzionali).
- `hooks/useBallCoordinates.ts` — TanStack Query + stato `filter` (home/away) e `view` (pitch/goal) + sintesi per squadra (`summaryHome/summaryAway`).
- `hooks/useShotDetails.ts` — apertura/chiusura modale + view model (`mapShotDetails`).
- `utils/field.ts` — geometria pura: `projectToPitch`, `projectToGoal`, `GOAL_FRAME`, `isOnFrame`, costanti pali/traversa.
- `utils/shots.ts` — dominio: `resolveShotOutcome`, `getOutcomeColor`, `resolveShotRadius(xG)`, `computeTeamShotSummary`, traduzioni esito/situazione/parte del corpo/placement.
- `components/` — `ShotSummaryBand` (xG), `TeamFilterChips`, `ShotViewToggle`, `PitchShotMap`, `GoalView`, `ShotDot`, `ShotLegend`, `ShotDetailsModal`, `LoadingState`.
- `screens/MatchBallCoordinatesTabScreen.tsx` — orchestratore (flag, analytics, stati, composizione).

## Grafica

- **Sintesi:** Expected Goals casa–trasferta + barra + tiri / in porta / gol per squadra.
- **Vista Campo:** mezzo campo verde (porta in alto); ogni tiro all'origine, **dimensione = xG** su un diametro compatto di 8–18 dp, colore = esito (gol verde · in porta blu · fuori vuoto · murato grigio · palo oro), gol con anello.
- **Vista Porta:** fotografia 4:3 con porta compatta e ampio spazio esterno; il placement via `goalmouth y/z` è calibrato sui pali/traversa misurati nell'asset e i tiri larghi/alti restano leggibili fuori dalla cornice.
- **Dettaglio:** tap su un tiro → esito, giocatore, minuto, **xG/xGOT**, situazione, parte del corpo, angolo porta e mini-porta 4:3 non deformata.

## Test

In `./__tests__`: geometria (`field.utils`), dominio (`shots.utils`), hook (`useBallCoordinates`, `useShotDetails`), componenti (`TeamFilterChips`, `ShotLegend`, `ShotDetailsModal`), screen smoke.

Verifica: `npm run module:verify -- match-completed-ball-coordinates`.
