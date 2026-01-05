# Standard Shared States + QueryState (Expo / React Native)

## Contesto
App mobile Expo + TypeScript con 5 domini in `src`:
- `homepage`, `league`, `team`, `player`, `match`

Totale moduli: ~24.

Situazione attuale:
- `EmptyState`/`ErrorView` sono stati centralizzati.
- `LoadingState` è locale per modulo (skeleton specifico per schermata).

## Obiettivo
Centralizzare gli state UI e standardizzare la gestione degli stati di query con un approccio **ibrido**:

- **90%**: usare componenti shared + `QueryState` con copy/CTA personalizzati per modulo.
- **10%**: creare wrapper locali solo quando serve layout/logica specifica.

## Deliverable
Creare:
- `EmptyState`
- `ErrorState`
- `QueryState`
- `index.ts` (barrel export)

## Struttura cartelle (implementata)

### Struttura (tree)
- `src/`
  - `shared/`
    - `ui/`
      - `states/`
        - `EmptyState.tsx`
        - `ErrorState.tsx`
        - `QueryState.tsx`
        - `index.ts`
  - `modules/`
    - `<domain>/`
      - `<module>/`
        - `components/`
          - `LoadingState.tsx` *(skeleton locale, coerente con la schermata)*

---

## Principi di qualità (non negoziabili)

**TypeScript strict:** props tipizzate bene, nessun `any`.

**API pulita, estendibile, “enterprise-grade”.**

**Accessibilità (a11y):**
- `accessibilityRole`, `accessibilityLabel` dove appropriato.

**Testability:**
- `testID` opzionale per i componenti state.

**Copy non tecnico:**
- niente “500”, “JSON parse error”, stack trace.

**Separazione messaggi:**
- `userMessage` (semplice, comprensibile)
- `debugMessage` (solo dev/log; mai mostrato in produzione)

---

## Componenti Shared

### 1) AppEmptyState

**Scopo**
- Mostrare “nessun contenuto” in modo utile e azionabile.

**API consigliata**
- `title: string`
- `subtitle?: string`
- `icon?: ReactNode` *(opzionale)*

**CTA primaria:**
- `actionLabel?: string`
- `onAction?: () => void`

**CTA secondaria (opzionale):**
- `secondaryActionLabel?: string`
- `onSecondaryAction?: () => void`

- `accessibilityLabel?: string`
- `testID?: string`

**Cause tipiche (da supportare con copy personalizzato)**
- Nessun dato reale disponibile (es. nessuna partita oggi)
- Filtri troppo stretti
- Ricerca senza risultati
- Dati non ancora disponibili (lineup/stats non pubblicate)
- First-time (nessun preferito / nessuna configurazione)
- Offline + cache vuota (empty “soft”)

**Copy pattern (regola)**
- Titolo: cosa succede (breve)
- Sottotitolo: perché / cosa puoi fare
- CTA primaria: azione che sblocca
- CTA secondaria: alternativa

---

### 2) AppErrorState

**Scopo**
- Mostrare errori in modo non tecnico, con retry e azioni alternative.

**API consigliata**
- `title: string` *(default: “Qualcosa è andato storto”)*
- `subtitle?: string`
- `onRetry?: () => void`

**Retry:**
- `retryLabel?: string`
- `retryTestID?: string`

**CTA secondaria:**
- `secondaryActionLabel?: string`
- `onSecondaryAction?: () => void`

**Debug (solo dev/log):**
- `debugMessage?: string`

- `accessibilityLabel?: string`
- `testID?: string`

**Categorie errori (da mappare a messaggi user-friendly)**
- Offline / Network
- Timeout
- 401 sessione scaduta
- 403 permessi/piano
- 404 risorsa non trovata
- 429 rate limit
- 5xx server
- Validation/Parsing *(messaggio generico)*

---

## QueryState (Shared)

**Scopo**  
Componente unico che gestisce lo stato della query e mostra:
- loading / error / empty / content

**Priorità (ordine)**
1. `isLoading` → loading  
2. `error` → error  
3. `isEmpty` → empty  
4. altrimenti → `children`

**API richiesta**

Props minime:
- `isLoading: boolean`
- `error: unknown | null`
- `isEmpty: boolean`
- `children: ReactNode`

Config per personalizzare per modulo *(no duplicazioni)*:
- `empty?: { title: string; subtitle?: string; actionLabel?: string; onAction?: () => void; secondaryActionLabel?: string; onSecondaryAction?: () => void; accessibilityLabel?: string; testID?: string }`
- `getErrorConfig?: (error: unknown) => { title?: string; subtitle?: string; onRetry?: () => void; retryLabel?: string; retryTestID?: string; secondaryActionLabel?: string; onSecondaryAction?: () => void; debugMessage?: string; accessibilityLabel?: string; testID?: string }`

Override opzionali *(se un modulo ha layout speciale)*:
- `renderLoading?: () => ReactNode`
- `renderEmpty?: () => ReactNode`
- `renderError?: (error: unknown) => ReactNode`

**Requisiti funzionali**
- Permettere testi e CTA personalizzati per ogni modulo tramite `empty` e `getErrorConfig`.
- Non mostrare messaggi tecnici all’utente.
- Supportare `debugMessage` solo in dev/log.
- `renderLoading` deve essere sempre definito dal modulo (niente fallback shared).

---

## Wrapper locali (solo quando serve)

Con la standardizzazione attuale:
- **Empty/Error:** non usare wrapper locali, usa direttamente `AppEmptyState`/`AppErrorState` o `QueryState`.
- **Loading:** `LoadingState` locale obbligatorio, con skeleton specifico per schermata/modulo.

**Obiettivo:** uniformita totale per empty/error e skeleton locale per i loading.

---

## Stato attuale (implementato)

### Shared states + QueryState
- Creati i componenti shared in `src/shared/ui/states` con default di copy/testID, styling via `theme` e logging `debugMessage` in `AppErrorState`.
- `QueryState` gestisce loading/error/empty/content e accetta config `empty`/`getErrorConfig` o override `render*` per casi speciali (loading sempre locale).

### Migrazione per modulo (QueryState + shared states)
- **homepage:** account, duels, home, today, price
- **leagues:** matchday, performance, quotes, referee, standings, statistics, teams
- **team:** formations, matches, overview, roster, statistics
- **player:** form, statistics, synopsis
- **match:** completed-ball-coordinates, completed-events, completed-formations, completed-statistics, upcoming-analysis, upcoming-combined-formations, upcoming-compare, upcoming-officials

### Wrapper locali mantenuti (layout/test/skeleton)
- Wrapper locali `EmptyState`/`ErrorView` rimossi: ora si usano direttamente `AppEmptyState`/`AppErrorState` con props per copy/testID/a11y.
- LoadingState locali mantenuti per skeleton specifici del modulo.
- Esempi di skeleton dedicati:
  - `team/statistics` (varianti table/heatmap)
  - `team/roster` (skeleton)
  - `leagues/standings` (skeleton)
  - `player/statistics` (shimmer)
  - `player/synopsis` (testID `loading-indicator`)
  - `leagues/quotes` (size/layout specifico)
- Retry testID specifici ora passati direttamente a `AppErrorState` via `retryTestID` quando necessari.

### Test
- Aggiunti test centralizzati per shared states e `QueryState` in `src/shared/ui/states/__tests__`.
- I test dei wrapper locali per Empty/Error sono stati rimossi o aggiornati per usare direttamente i componenti shared.

---

## Checklist di migrazione (task spuntabili)

- [x] Creare cartella `src/shared/ui/states`
- [x] Rimuovere `AppLoadingState.tsx` (loading solo locale)
- [x] Implementare `AppEmptyState.tsx`
- [x] Implementare `AppErrorState.tsx`
- [x] Implementare `QueryState.tsx`
- [x] Creare `index.ts` (barrel export)
- [x] Aggiornare il modulo homepage-account
- [x] Aggiornare il modulo homepage-duels
- [x] Aggiornare il modulo homepage-home
- [x] Aggiornare il modulo homepage-today
- [x] Aggiornare il modulo homepage-price
- [x] Aggiornare il modulo league-matchday
- [x] Aggiornare il modulo league-performance
- [x] Aggiornare il modulo league-quotes
- [x] Aggiornare il modulo league-referee
- [x] Aggiornare il modulo league-standings
- [x] Aggiornare il modulo league-statistics
- [x] Aggiornare il modulo league-teams
- [x] Aggiornare il modulo team-formations
- [x] Aggiornare il modulo team-matches
- [x] Aggiornare il modulo team-overview
- [x] Aggiornare il modulo team-roster
- [x] Aggiornare il modulo team-statistics
- [x] Aggiornare il modulo player-form
- [x] Aggiornare il modulo player-statistics
- [x] Aggiornare il modulo player-synopsis
- [x] Aggiornare il modulo match-completed-ball-coordinates
- [x] Aggiornare il modulo match-completed-events
- [x] Aggiornare il modulo match-completed-formations
- [x] Aggiornare il modulo match-completed-statistics
- [x] Aggiornare il modulo match-upcoming-analysis
- [x] Aggiornare il modulo match-upcoming-combined-formations
- [x] Aggiornare il modulo match-upcoming-compare
- [x] Aggiornare il modulo match-upcoming-officials
- [ ] Aggiungere convenzione per copy *(i18n keys)* se applicabile
- [ ] Verificare a11y + `testID` dove serve

---

## Note finali
Questo standard riduce duplicazioni, migliora coerenza UX e rende la manutenzione più semplice.

Ogni modulo può personalizzare testo/CTA senza creare 24 varianti di componenti.
