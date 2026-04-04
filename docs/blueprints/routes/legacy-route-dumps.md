# Legacy Route Dumps

Archivio creato il `2026-04-04` durante `BUNDLE-32`.

## Rimossi da `app/**`

- `app/match/[id].md`
- `app/player/[id].md`
- `app/team/[id].md`

## Classificazione

- I tre file erano dump markdown di route legacy, non route runtime attive.
- Contenevano snapshot di implementazioni precedenti e note di ownership miste al codice.
- La source of truth runtime resta nelle route `.tsx` vive e nei moduli `src/**`.

## Note preservate

- `match`: il dump descriveva la vecchia composizione monolitica della pagina partita; il runtime attivo usa la route canonica `app/match/[id]/**` e i moduli condivisi sotto `src/app-lib/match/**` e `src/modules/match/**`.
- `player`: il dump documentava il vecchio split "header legacy + tab delegate"; il runtime attivo vive sotto `app/player/[id]/**` e `src/modules/player/**`.
- `team`: il dump documentava il vecchio split roster/non-roster della detail route; il runtime attivo vive sotto `app/team/[id]/**` e `src/modules/team/**`.

## Decisione

I dump markdown non devono restare in namespace runtime `app/**`. Eventuali note storiche o di ownership vanno conservate in `docs/**`, mentre il comportamento dell'app va mantenuto solo nei file route e moduli attivi.
