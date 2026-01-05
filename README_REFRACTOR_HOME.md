# Refactor — homepage migration (branch: refactor/homepage-migrate)

Stato attuale (sintesi)

- Migrazione incrementale del modulo `homepage/leagues` completata per i componenti e hook principali: `SearchBar`, `useSearch`, `OptimizedLeaguesGrid`, `useLeagues` (ora module-local) e `LeagueCard`.
- Aggiunto adapter service `getLeagues` e barrel `services/index.ts`.
- Spostati stili inline principali in `StyleSheet` e introdotti token colore in `constants/index.ts` (`COLORS`).
- Uniformati gli export a `named exports` per il nuovo modulo e aggiornati i barrel (`components/index.ts`, `hooks/index.ts`, `services/index.ts`, `src/modules/homepage/index.ts`).
- Tutti i cambi sono stati committati e pushati sulla branch `refactor/homepage-migrate`.

File principali modificati/creati

- src/modules/homepage/leagues/components/
  - SearchBar.tsx (convertito a named export, StyleSheet)
  - OptimizedLeaguesGrid.tsx (convertito a named export, StyleSheet)
  - LeagueCard.tsx (migrato da `app/components`)
  - index.ts (barrel aggiornato)
- src/modules/homepage/leagues/hooks/
  - useLeagues.ts (module-local)
  - useSearch.ts (migrato)
  - index.ts
- src/modules/homepage/leagues/services/
  - getLeagues.ts (adapter)
  - index.ts (export { getLeagues })
- src/modules/homepage/leagues/constants/index.ts (COLORS)
- src/modules/homepage/leagues/types/index.ts
- src/modules/homepage/leagues/screens/LeaguesScreen.tsx (aggiornato per usare i barrel)
- src/modules/homepage/index.ts (barrel)

Stato lint / CI

- Pre-commit (lint-staged + eslint --fix + prettier) è stato usato durante i commit. Ho risolto gli errori bloccanti (import/export, prefer-named-exports).
- Rimangono alcune warning relative a regole di stile (alcuni casi minori di color literals o ordering che sono stati ridotti spostando stili in StyleSheet).
- Root `tsc` non dovrebbe essere stato interrotto (abbiamo mantenuto i path e non toccato le funzioni Deno). Consigliare eseguire `npm run typecheck` prima di aprire PR.

Checklist prima di avviare la sessione di sviluppo

1. Esegui: lint e typecheck
   - npm run lint:fix (o yarn lint:fix)
   - npm run typecheck
2. Controlla variabili d'ambiente supabase (EXPO_PUBLIC_SUPABASE_URL/ANON_KEY) sul tuo ambiente se vuoi fetch reale; altrimenti il codice usa fallback/mock.
3. Avvia il dev server e test manuale su emulator/device
   - npx expo start (o npm run start)
4. Verifica visivamente le schermate: ricerca, lista campionati, navigazione verso league/team/player.
5. Aprire PR con descrizione: cosa è stato migrato, cosa resta da pulire (inline styles residui, refactor tokens aggiuntivi, rimozione di re-export temporanei).

Prossimi passi raccomandati (posso eseguirli in ordine)

- Miglioramenti rapidi: rimuovere ogni re-export temporaneo rimanente (fatto per LeagueCard), consolidare eventuali helper duplicati.
- Pulizia: rimuovere warning rimanenti (color literals minori / ordering) se vuoi zero warning su pre-commit.
- Test: eseguire `npx expo start` e testare su device.

Vuoi che proceda ora con:
A) eseguire i comandi di lint e typecheck qui (li lancio e riporto output), oppure
B) avviare la sessione di sviluppo (`npx expo start`) per test manuale, oppure
C) aggiornare anche `docs/Refactor.md` con la checklist e note di design?

Scegli una opzione ed eseguo.
