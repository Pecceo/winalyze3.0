# Leagues · Statistics (Statistiche) — modulo React Native (Expo) + TypeScript

## 1) Titolo + TL;DR

**Modulo:** `src/modules/leagues/statistics`  
**Scopo:** statistiche della lega come **classifica di categoria**: toggle Squadre/Giocatori,
**chip categorie** orizzontali e per la categoria attiva **podio top-3 con medaglie**
(oro/argento/bronzo) + **righe 4–10 con barre** proporzionali al valore del leader.

Cosa offre, in breve:

- Una screen pronta: `StatisticsScreen` (export pubblico del modulo).
- Hook `useLeagueStatistics(leagueId)` / `useLeagueTeamStatistics(leagueId)` basati su
  **TanStack Query**: fetch multi-categoria, caching, fallimenti parziali; espongono sia
  la top-3 (`data`) sia le **liste complete** (`fullData`, usate per il top 10 senza fetch extra).
- Service su **Supabase**, validazione runtime con **Zod** e adapter raw→domain.
- UI modulare: `ViewModeToggle` (pill), `CategoryChips`, `Leaderboard` (podio + righe con barre),
  `LoadingState` + stati condivisi via `QueryState`. Banner errore parziale e regole
  min-presenze per le coppe mantenuti. Il vecchio flusso "Mostra Altro" + modal è stato rimosso.
- Nel podio il logo usa il 72% del diametro del cerchio, così stemmi con poco margine interno non
  toccano il bordo-medaglia.

**Quando usarlo**

- Quando vuoi una pagina “Statistiche lega” basata sui top player per categoria.
- Quando i dati arrivano da Supabase (tabella `player_general_stats` + join `players` e `teams`).
- Quando vuoi caching coerente e riuso dati tra screen e modal tramite TanStack Query.

---

## 2) Panoramica

### Responsabilità del modulo

Include:

- Rendering delle sezioni per categoria (Top 3) e del modal “Top 20”.
- Fetch concorrente “a batch” delle categorie, con gestione **fallimenti parziali**.
- Caching e prefetch su TanStack Query.
- Validazione runtime dei dati con Zod.
- Formattazione valori per categoria.

Non include (dal codice fornito):

- Invalidation da mutazioni (solo read).

### Entry point (API pubblica)

L’entry point del modulo è `./index.ts`, che esporta:

- `StatisticsScreen` da `./screens/StatisticsScreen`

Import:

```ts
import { StatisticsScreen } from '@/src/modules/leagues/statistics';
```

Riferimento: `./index.ts`

---

## 3) Come si usa

### Navigazione / Screen

La screen principale è `StatisticsScreen` (`./screens/StatisticsScreen.tsx`).

Props disponibili (dal codice):

- `leagueId: string` (**obbligatoria**)

Esempio coerente con la firma reale:

```tsx
import { StatisticsScreen } from '@/src/modules/leagues/statistics';

export function LeagueStatisticsRoute({ leagueId }: { leagueId: string }) {
  return <StatisticsScreen leagueId={leagueId} />;
}
```

Riferimento: `./screens/StatisticsScreen.tsx`

### Come funziona “Mostra Altro” (modal)

- Ogni sezione chiama `modal.onOpen({ title, field })`.
- `useCategoryModal` prefetch-a la Top 20 e poi apre il modal.
- Il modal renderizza `PlayerRow` per tutti i risultati e può essere chiuso.

Riferimenti:

- `./hooks/useCategoryModal.ts`
- `./components/CategorySection.tsx`
- `./components/StatisticsModal.tsx`

### Requisiti: parametri e dipendenze dati

Input obbligatorio:

- `leagueId` (usato in tutte le query key e nella select Supabase)

Dipendenze runtime necessarie:

- `QueryClientProvider` (TanStack Query) a livello app.
- Supabase client inizializzato (via `getSupabaseClient()`), altrimenti il service lancia errore.

Riferimenti:

- `./services/queries.ts`
- `./services/queryKeys.ts`

---

## 4) Architettura interna

### `screens/`

- `./screens/StatisticsScreen.tsx`
  - Orchestratore UI:
    - usa `useLeagueStatistics(leagueId)` per avere `data`, `loading`, `error`, `failedCategories`.
    - renderizza una `CategorySection` per ogni categoria restituita da `getCategories()` (titoli i18n runtime).
    - gestisce gli stati **loading/error/empty** con `QueryState` + `AppEmptyState`/`AppErrorState` (dallo shared).
    - integra `useCategoryModal(leagueId)` per aprire `StatisticsModal`.
    - tracking eventi:
      - `Leagues.Statistics.Opened`
      - `Leagues.Statistics.Navigate.Player` (con navigazione reale `router.push('/player/:id')`)

Riferimento: `./screens/StatisticsScreen.tsx`

### `components/`

- `./components/CategorySection.tsx`
  - Responsabilità:
    - render Top 3 giocatori (o skeleton se `loading`).
    - azione `Mostra Altro` (chiama `onMore`).
    - gestione fallimento categoria: se `failed` mostra pulsante “Riprova” (`testID="retry-category"`).
  - Nota tecnica: navigazione e tracking avvengono solo su `onPress` (no doppia chiamata `onPressIn`).

- `./components/StatisticsModal.tsx`
  - Modal “pageSheet” che mostra la Top 20 della categoria.
  - `visible` controlla apertura.
  - Bottone close con `testID="close-modal"`.
  - Render righe con `testID="player-row-${index}"`.

- `./components/PlayerRow.tsx`
  - Riga giocatore:
    - avatar (`expo-image`)
    - nome (formattato con `formatPlayerName` da `@/shared/utils/format`)
    - squadra
    - valore formattato `valueLabel`

- `./components/LoadingState.tsx`
  - Spinner + label opzionale.

Riferimenti:

- `./components/CategorySection.tsx`
- `./components/StatisticsModal.tsx`
- `./components/PlayerRow.tsx`
- `./components/LoadingState.tsx`
- `./components/ErrorView.tsx`
- `./components/EmptyState.tsx`

### `hooks/`

- `./hooks/useLeagueStatistics.ts`
  - Responsabilità:
    - scarica (Top 20) per ogni categoria, ma espone **Top 3** per UI.
    - batching concorrenza: esegue le categorie a chunk da 3 con `Promise.allSettled`.
    - gestisce fallimenti parziali: una categoria che fallisce produce `[]` e viene aggiunta a `failedCategories`.
    - “fan-out cache”: per ogni categoria salva in cache anche la risposta per il modal (`setQueryData` su `categoryTop`).
    - prefetch di 3 categorie principali (`total_goals`, `total_assists`, `rating_avg`).
  - Caching:
    - `staleTime`: 30 min
    - `gcTime`: 24h
    - `refetchOnWindowFocus: false`, `refetchOnReconnect: true`
  - QueryKey principale:
    - `[..., leaguesStatisticsKeys.league(leagueId), 'all_categories', 'limit', 20]`
  - Tracking:
    - `Leagues.Statistics.Fetch.Success|Empty|Error` con `durationMs`, `total`, `perCategoryCounts`, `failedCategories`.
    - retry mirato: `retryCategory(field)` refetcha solo la categoria fallita e aggiorna cache/top3 senza refetch globale.

- `./hooks/useCategoryModal.ts`
  - Responsabilità:
    - gestisce stato `open/title/field`.
    - apre il modal tramite `onOpen({ title, field })` eseguendo prima un prefetch.
    - fetch abilitato SOLO quando `open && field`.
  - QueryKey:
    - `leaguesStatisticsKeys.categoryTop(leagueId, field, 20, excludeGK)`
  - Tracking:
    - `Leagues.Statistics.ShowMore.Opened`
    - `Leagues.Statistics.ShowMore.Success|Error` con `durationMs`.

Riferimenti:

- `./hooks/useLeagueStatistics.ts`
- `./hooks/useCategoryModal.ts`

### `services/`

- `./services/queryKeys.ts`
  - Convenzione fondamentale: queryKey **solo primitivi** (commento EX-005/EX-020).
  - Chiavi principali:
    - `leaguesStatisticsKeys.root`
    - `leaguesStatisticsKeys.league(leagueId)`
    - `leaguesStatisticsKeys.categoryTop(leagueId, field, limit, excludeGK)`

- `./services/queries.ts`
  - Service unico (nel codice fornito): `fetchPlayerStatsByCategory({ leagueId, field, limit, excludeGK, signal })`.
  - Supabase:
    - tabella: `player_general_stats`
    - join:
      - `players:players!player_general_stats_player_id_fkey(...)`
      - `teams:teams!fk_team(...)`
    - ordina per `field` desc.
    - se `excludeGK` → `neq('players.position_id', 1)`.
  - Validazione:
    - mapping raw→domain → validazione resiliente: se alcune righe sono invalide, vengono scartate e tracciate (`Leagues.Statistics.Data.InvalidRow` con `invalidCount`), restituendo comunque le righe sane; se tutte invalide → throw.
  - Error handling:
    - se client non inizializzato → throw Error.
    - logga con `logger.error`.
    - in caso di Abort → viene tracciato `Leagues.Statistics.Fetch.Timeout` e lanciato `AbortError` (gestito a livello hook/UI per non confondere con stato empty).

- `./services/schemas.ts`
  - Zod + tipi:
    - `CategoryField` (union literal)
    - `PlayerStat` e `PlayerStatSchema`
    - `Category` e `CategorySchema`

- `./services/adapters.ts`
  - `mapRawRowToPlayerStat(item, field, opts)`:
    - converte `item[field]` in numero.
    - fallback immagini con Dicebear quando mancano `team.logo` o `player.image_path`.
    - `unknownTeamLabel` localizzato (il service passa una stringa i18n del modulo).

Riferimenti:

- `./services/queryKeys.ts`
- `./services/queries.ts`
- `./services/schemas.ts`
- `./services/adapters.ts`

### `constants/`

- `./constants/tokens.ts` — tokens locali (colori/spaziature/radii).
- `./constants/excludeGK.ts` — mappa `CATEGORY_EXCLUDE_GK` (quali categorie escludono i portieri).

Riferimenti:

- `./constants/tokens.ts`
- `./constants/excludeGK.ts`

### `utils/`

- `./utils/formatters.ts`
  - `CATEGORY_FORMATTERS`: formatter per categoria (es. `rating_avg` → 1 decimale).
  - `getCategoryFormatter(field)` con fallback.
  - wrapper sicuro `formatPlayerName` (try/catch) che delega a `@/shared/utils/format`.

Riferimento: `./utils/formatters.ts`

### `__tests__/`

- `./__tests__/useLeagueStatistics.spec.ts`:
  - top3 per categoria
  - fallimenti parziali e `failedCategories`
  - batch chunk da 3 (non blocca categorie sane)

- `./__tests__/useCategoryModal.spec.tsx`:
  - apertura modal e fetch Top 20

- `./__tests__/StatisticsModal.spec.tsx`:
  - render modal e close
  - press su valore (verifica che `onNavigatePlayer` venga chiamato: l’evento scatta dal `PlayerRow`)

- `./__tests__/CategorySection.spec.tsx`:
  - render lista e “Mostra Altro”
  - press su giocatore
  - empty state

- `./__tests__/queryKeys.spec.ts`:
  - formato delle query keys e differenze al cambio parametri

Riferimenti:

- `./__tests__/*`

---

## 5) Flusso dati (data flow)

Diagramma testuale (coerente con i file):

```
UI (StatisticsScreen)
→ Hook (useLeagueStatistics)
→ Service (fetchPlayerStatsByCategory)
→ Supabase (player_general_stats + join players/teams)
→ Adapter (mapRawRowToPlayerStat)
→ Validazione (PlayerStatListSchema)
→ ritorno all'Hook (TopMap: top3 per field + failedCategories)
→ UI (CategorySection + PlayerRow)

UI (CategorySection → onMore)
→ Hook (useCategoryModal.onOpen)
→ Prefetch TanStack Query (categoryTop)
→ Query (enabled: open && field)
→ Service (fetchPlayerStatsByCategory)
→ Modal (StatisticsModal)
→ UI (PlayerRow)
```

### Caching, prefetch e condivisione dati

- Le query key sono centralizzate in `./services/queryKeys.ts` e composte solo da primitivi.
- `useLeagueStatistics`:
  - fa fetch di ogni categoria (Top 20), poi espone Top 3.
  - salva la lista completa in cache per il modal via `setQueryData` sulla key `categoryTop(...)`.
  - fa prefetch di 3 categorie principali all’avvio (EX-018).

### Gestione error/loading/empty

- **Screen loading:** `loading` → `LoadingState` (`./components/LoadingState.tsx`).
- **Screen error:** `error` booleano → `AppErrorState` con retry (`refresh`).
- **Screen empty:** tutte le categorie vuote → `AppEmptyState`.
- **Fallimenti parziali:** se una categoria fallisce, quella sezione mostra “Riprova” (prop `failed`).
  - Nota: il retry di categoria chiama `retryCategory(field)` e refetcha solo la categoria fallita (invalida la query key dedicata) senza ricaricare tutte le altre.

Riferimenti:

- `./screens/StatisticsScreen.tsx`
- `./hooks/useLeagueStatistics.ts`
- `./components/CategorySection.tsx`

---

## 6) Convenzioni & pattern del modulo

### Naming

- Query keys: `leaguesStatisticsKeys.*` (`./services/queryKeys.ts`).
- Fetch service: `fetchPlayerStatsByCategory` (`./services/queries.ts`).
- Adapter dedicato: `mapRawRowToPlayerStat` (`./services/adapters.ts`).
- Schemi Zod: `./services/schemas.ts`.

### Error handling

- Service:
  - log con `logger.error`.
  - in caso di payload invalidato da Zod → throw `Error('Invalid player statistics data')`.
  - in caso di righe parzialmente invalide → scarta solo quelle, traccia `Leagues.Statistics.Data.InvalidRow` e ritorna i validi.
  - in caso di Abort → traccia `Leagues.Statistics.Fetch.Timeout` e lancia `AbortError`.
- UI:
  - errore globale → `AppErrorState`.
  - errore parziale → `failedCategories` + CTA “Riprova” a livello sezione.

Riferimenti:

- `./services/queries.ts`
- `./hooks/useLeagueStatistics.ts`
- `./components/ErrorView.tsx`

### i18n

- Bundle locale registrato in `./i18n/register.ts` (namespace `leagues.statistics`).
- Helper `ls(...)` per le stringhe del modulo; `t(...)` resta per chiavi comuni (`common.*`).
- Risorse in `./i18n/it.json` e `./i18n/en.json`.

Riferimenti:

- `./screens/StatisticsScreen.tsx`
- `./services/queries.ts`

### Tokens/design system

- Tokens locali in `./constants/tokens.ts` (colors/spacing/radii).
- Usati per stile coerente tra screen, sezioni e modal.

Riferimenti:

- `./constants/tokens.ts`

### `i18n/`

- `./i18n/register.ts`
  - Registra bundle `it` e `en` nel namespace `leagues.statistics`.
  - Espone helper `ls(...)` per le traduzioni.

- `./i18n/it.json`, `./i18n/en.json`
  - Dizionari di stringhe UI per il modulo.

Riferimenti:

- `./i18n/register.ts`
- `./i18n/it.json`
- `./i18n/en.json`

### Dipendenze e integrazioni (visibili nel codice)

- **TanStack Query**: `useQuery`, `useQueryClient`, `prefetchQuery`, `setQueryData`.
- **Supabase**: `getSupabaseClient()` e query su tabelle.
- **Zod**: validazione `PlayerStatListSchema`.
- **Expo**: `expo-image`.
- **Icons**: `lucide-react-native`.
- **Logger**: `@/core/logger/logger`.
- **Analytics**: `track(...)`.

---

## 7) Testing

### Come eseguire i test

Il comando dipende dalla configurazione del repo (Jest/runner). In generale:

- `npm test`
- oppure un comando dedicato tipo `npm run test:<modulo>` (verificare in `package.json`).

### Mappa test → feature

- `./__tests__/useLeagueStatistics.spec.ts`
  - Top 3 per categoria.
  - Fallimenti parziali e `failedCategories`.
  - Esecuzione “a batch” (chunk da 3) senza blocchi.

- `./__tests__/useCategoryModal.spec.tsx`
  - Apertura modal e fetch della Top 20.

- `./__tests__/StatisticsModal.spec.tsx`
  - Render e chiusura.
  - Tap su riga (tramite `PlayerRow`) richiama `onNavigatePlayer`.

- `./__tests__/CategorySection.spec.tsx`
  - Render titolo/righe.
  - CTA “Mostra Altro”.
  - Tap su giocatore.
  - Empty state.

- `./__tests__/queryKeys.spec.ts`
  - Stabilità/formato primitive-only delle query key.

### Suggerimenti su nuovi test utili

- Test service `fetchPlayerStatsByCategory` con:
  - `excludeGK: true` (verifica che applichi il filtro `players.position_id != 1`).
  - errore Supabase → throw.
  - validazione Zod fallita → throw.
- Test di integrazione screen+modal: apertura modal da “Mostra Altro” e render Top 20.

---

## 8) Appendice

### File map (tabella: file → ruolo)

| File                                      | Ruolo                                                                           |
| ----------------------------------------- | ------------------------------------------------------------------------------- |
| `./index.ts`                              | Export pubblico del modulo (`StatisticsScreen`)                                 |
| `./screens/StatisticsScreen.tsx`          | Screen principale: stati UI, sezioni, modal, tracking                           |
| `./hooks/useLeagueStatistics.ts`          | Fetch categorie (Top 20), espone top3, batching + fallimenti parziali, prefetch |
| `./hooks/useCategoryModal.ts`             | Stato e fetch del modal Top 20 per categoria                                    |
| `./services/queryKeys.ts`                 | Factory queryKey primitive-only                                                 |
| `./services/queries.ts`                   | Fetch Supabase per categoria, join, order, filtro GK                            |
| `./services/adapters.ts`                  | Mapping raw→domain (`PlayerStat`) con fallback immagini                         |
| `./services/schemas.ts`                   | Zod + tipi (`CategoryField`, `PlayerStat`, `Category`)                          |
| `./components/CategorySection.tsx`        | UI sezione (top3 + CTA + retry categoria)                                       |
| `./components/StatisticsModal.tsx`        | Modal Top 20                                                                    |
| `./components/PlayerRow.tsx`              | Riga giocatore (press → callback)                                               |
| `./components/LoadingState.tsx`           | Spinner + label                                                                 |
| `./constants/tokens.ts`                   | Tokens locali                                                                   |
| `./constants/excludeGK.ts`                | Mappa excludeGK per categoria                                                   |
| `./i18n/register.ts`                      | Registrazione bundle i18n (it/en) + helper `ls(...)`                            |
| `./i18n/it.json`                          | Traduzioni italiane per il modulo                                               |
| `./i18n/en.json`                          | Traduzioni inglesi per il modulo                                                |
| `./utils/formatters.ts`                   | Formatter per categoria + wrapper nome giocatore                                |
| `./__tests__/useLeagueStatistics.spec.ts` | Test hook orchestratore                                                         |
| `./__tests__/useCategoryModal.spec.tsx`   | Test hook modal                                                                 |
| `./__tests__/StatisticsModal.spec.tsx`    | Test modal                                                                      |
| `./__tests__/CategorySection.spec.tsx`    | Test sezione categoria                                                          |
| `./__tests__/queryKeys.spec.ts`           | Test query keys                                                                 |

### Assunzioni

- Esistono in Supabase:
  - tabella `player_general_stats` con i campi di `CategoryField` (es. `total_goals`, `rating_avg`, ...)
  - tabelle `players` e `teams` accessibili via join come in `./services/queries.ts`.
- L’app configura un `QueryClientProvider` a livello root.
- Le immagini di fallback via Dicebear sono accettabili lato prodotto (sono hardcoded nell’adapter).

### Informazioni mancanti

Nessun file del modulo risulta mancante rispetto alla struttura allegata.

Per una documentazione ancora più “plug & play” sulla navigazione, servirebbe vedere dove viene montata `StatisticsScreen` (routing) e come dovrebbe avvenire la navigazione reale verso il player (attualmente si fa solo `track`).

Suggeriti (fuori dal modulo):

- Router/route che usa la screen.
- Modulo player (API di navigazione o screen di destinazione).

### Note tecniche

- In `StatisticsScreen` la callback `onNavigatePlayer` traccia e naviga con `router.push('/player/:id')`.
- In `CategorySection` la navigazione avviene solo su `onPress` per evitare doppie chiamate (niente `onPressIn`).
- `useLeagueStatistics` usa `setQueryData` con cast “manuale” di `qc` per chiamare `setQueryData`: funziona, ma è un punto da mantenere coerente se cambiano tipi/toolchain.
- L’adapter genera URL Dicebear per `teamLogo` e `photo` se mancanti: comportamento utile, ma va considerato in termini di privacy/asset policy.
