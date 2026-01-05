Perfetto, ecco il README.md aggiornato con tutte le proposte integrate, Supabase Auth al posto di Clerk, roadmap concreta e sezioni aggiuntive per automazione, sicurezza, performance, SLO, DX e policy operative. Copia/incolla nel repository come README.md.

---

# WinAlyze — Engineering Handbook e Guida al Progetto

Benvenuto in WinAlyze! Questo documento definisce come lavoriamo, come è strutturato il codice, quali standard seguiamo e quali strumenti usiamo per garantire qualità, scalabilità e velocità di sviluppo.

Obiettivo: refactor professionale dell’intero progetto mantenendo grafica e logica attuali, ma portando struttura, qualità del codice, toolchain e processi a livello top. Nota: il refactor include TUTTE le sottocartelle di app/ (es. app/homepage/leagues, app/match/upcoming, ecc.), non solo alcune.

Indice

- Filosofia di lavoro e fasi
- Stack decisionale (cosa usiamo e perché)
- Architettura e struttura cartelle
- Blueprint di un modulo
- Standard di codice, TypeScript e commenti
- Gestione env, segreti e configurazione
- Logging, error tracking e analytics
- Data fetching, stato e caching
- Navigazione, route guards e validazione
- i18n (internazionalizzazione)
- Performance e accessibilità
- Testing e qualità
- CI/CD, release e branching
- Sicurezza e privacy (PII)
- Documentazione in repository
- Checklist per refactor di un modulo
- Roadmap iniziale (Alpha) — dettagliata
- Automazione e enforcement
- Eccezioni e pragmatic defaults
- Policy i18n per codice legacy
- Testing avanzato (mocking, E2E)
- CI/CD: segreti, rollbacks e kill-switch
- Metriche e SLO minimi
- Performance budget
- Developer Experience (DX)
- Sicurezza e compliance (dipendenze)

Filosofia di lavoro e fasi

Lavoriamo per step, con refactor progressivi ma sostanziosi. Manteniamo UI e logica attuale, introducendo struttura, strumenti e qualità.

Fasi operative per ogni intervento:

1. Analisi: revisioniamo il primo messaggio con file target e struttura attuale. Se servono altri file, li richiediamo.
2. Pianificazione: definiamo miglioramenti e impatti (senza cambiare grafica/logica).
3. Implementazione step-by-step: refactor mirato (struttura, tipi, commenti, test, logging).
4. Verifica: test locali e in CI, QA veloce in app.
5. Documentazione: commenti nei file, ADR se decisione architetturale, SUMMARY per sommario refactor, TODO per reminder modifiche extra refactor, update README/CONTRIBUTING.
6. Rollout: PR con checklist, code review, merge, EAS Update/Build come da canale.

Stack decisionale (cosa usiamo e perché)

Piattaforme e runtime

- Target: iOS e Android (no Web).
- Base: Expo SDK (ultima stabile) + React Native.
- Node: LTS 20.x (forzato via .nvmrc).
- Package manager: npm.

Navigazione e routing

- expo-router per routing file-based dentro app/.
- Route guards: sì, con validazione parametri tramite Zod.
- Struttura: app/ contiene solo gli screen (thin), la logica/UI vive in src/.

Stato, fetching e storage

- Data fetching/caching: TanStack Query (standard di progetto) con persistenza, retry/backoff e invalidation.
- Stato globale non-server: Zustand (leggero e scalabile) per UI/feature flags/local app state.
- Storage:
  - MMKV per storage ultra-performante di preferenze e cache non sensibili.
  - Expo SecureStore per credenziali/token sensibili (sessioni Supabase Auth).

Stile e design system

- UI invariata. Introduciamo “design tokens” (colori, spaziatura, tipografia, dimensioni) come costanti centralizzate, senza cambiare grafica: eliminano hard-coded values e aumentano coerenza.
- Niente UI library invadenti all’inizio (evitiamo Restyle/Tamagui/Tailwind). Usiamo StyleSheet/Style object + tokens tipizzati. Possibile adozione graduale in futuro.

i18n

- i18next con tipi, fallback e gestione dei namespace. Migriamo da lib/translations.ts a una struttura i18n completa e tipizzata.

Logging, error tracking, analytics, feature flags

- Error tracking: Sentry (standard de facto su RN/Expo).
- Logger centralizzato:
  - Livelli: debug/info/warn/error.
  - Dev: stampa leggibile in console.
  - Prod: console.log bloccato; il logger invia a Sentry (breadcrumbs/eventi) e, se necessario, a endpoint Supabase per log applicativi.
- Analytics: PostHog (privacy-friendly, potente, anche self-hosted; include feature flags e funnels).
  - Wrapper typed per event tracking.
  - Naming convenzione standard (vedi sezione dedicata).
- Feature flags e remote config: PostHog Flags con kill-switch remoto per disabilitare immediatamente funzionalità critiche in Alpha.

Qualità del codice

- TypeScript: strict mode, noUncheckedIndexedAccess, exactOptionalPropertyTypes.
- ESLint + Prettier obbligatori in CI e pre-commit (husky + lint-staged).
- Import order, niente default exports (preferiamo named exports).
- Path alias: @/ punta a src.
- Barrels file (index.ts) per API pulita dei moduli.

Testing

- Unit/UI: Jest + React Native Testing Library.
- E2E: Detox (introdotto gradualmente per flussi critici).
- Coverage: target 80% a regime; in Alpha accettiamo >70% e saliamo progressivamente.

CI/CD e release

- CI: GitHub Actions (lint, typecheck, test, build).
- Build/OTA: EAS Build + EAS Update con 3 canali: development, staging, production.
- Versioning/changelog: Conventional Commits + Release Please (GitHub Action) per CHANGELOG automatico e bump semantico. app.config.ts legge la versione da package.json.
- Branching: GitHub Flow (main + feature branches). PR piccole, atomiche e ben descritte.

Sicurezza, env e segreti

- Env per ambiente: .env.development, .env.staging, .env.production.
- Validazione env con Zod (fail fast se manca qualcosa).
- Segreti: mai in git. In locale via .env\*, in CI/EAS via Secrets. Token sensibili in SecureStore. Dati non sensibili persistiti in MMKV.
- PII: policy di masking nei log (mai email complete o ID sensibili in chiaro).

Backend, Auth e tipi

- Backend: Supabase (tipi generati dallo schema con supabase CLI).
- Auth: Supabase Auth.
- Adapter layer: normalizziamo le response (DB -> domain model), validate con Zod e tipi a compile-time dai types generati.

Architettura e struttura cartelle

Obiettivo: schermi “magri” in app/ (solo routing/layout), logica/servizi/UI componibili in src/.

Struttura principale
.
app/ # expo-router: solo schermi + layout
\_layout.tsx
(tabs)/
\_layout.tsx # bottom tabs: leagues, matches, price, winai, account
leagues.tsx # thin screen -> modules/homepage/leagues/screens
matches.tsx
price.tsx
winai.tsx # placeholder per ora
account.tsx
match/
upcoming.tsx # thin screen -> modules/match/match-upcoming/screens
completed.tsx # thin screen -> modules/match/match-finished/screens
league/
[id].tsx # thin screen -> modules/league/screens
... # altre route se presenti

src/
core/
config/
theme/
navigation/
i18n/
logger/
analytics/
storage/
api/
constants/
hooks/
utils/
types/
modules/
homepage/
leagues/
screens/
LeaguesScreen.tsx
components/
CompareTeams/
CompareTeams.tsx
CompareTeamRow.tsx
LeaguesSearchBar/
LeaguesSearchBar.tsx
... # altri componenti SOLO della tab Leagues
hooks/
useLeaguesData.ts
useCompareTeams.ts
services/
queries.ts
adapters.ts
schemas.ts
queryKeys.ts
constants/
index.ts
types/
index.ts
utils/
index.ts
index.ts # barrel API della tab
today/ # tab "Oggi"
screens/
TodayScreen.tsx
components/
hooks/
services/
queries.ts # usa servizi di dominio modules/match/\*
queryKeys.ts
...
price/
screens/
PriceScreen.tsx
...
winai/ # placeholder tab
screens/
WinAIScreen.tsx
...
account/
screens/
AccountScreen.tsx
...
index.ts # barrel API di homepage (esporta le tab)
match/
match-upcoming/
screens/
UpcomingMatchesScreen.tsx
components/
hooks/
services/
queries.ts
adapters.ts
schemas.ts
queryKeys.ts
constants/
types/
utils/
index.ts
match-finished/
screens/
FinishedMatchesScreen.tsx
...
detail/
screens/
MatchDetailScreen.tsx
...
index.ts # barrel API del dominio match
league/
screens/
LeagueDetailScreen.tsx
services/
queries.ts
queryKeys.ts
...
team/
...
player/
...
shared/
components/
forms/
list/
app-entry/

Note:

- app/ contiene solo route e layout; punta a componenti e logica dentro src/modules e src/shared.
- Ogni modulo ha cartelle interne (components, hooks, services, constants, types, utils).
- Core contiene i “mattoni” base riutilizzabili da tutti.

Perché questa è la migliore per noi:

- Coerenza: ogni tab della homepage vive nel suo “slice” con components/hooks/services propri (e.g., compare-teams e search-bar restano dentro leagues).
- Zero duplicazioni di dominio: servizi e tipi di match/league/team/player vivono in moduli dedicati e vengono usati dalle tab (homepage non reimplementa logica di dominio).
  Leggibilità del routing: app/ rimane sottilissimo; ogni screen importa la sua “Screen” dal modulo corretto.
- Scalabilità: puoi aggiungere nuove tab o sottopagine senza impattare altre feature.

Regole di dipendenze (fondamentali)

Consentito: homepage/\* -> domain (match/league/team/player), shared, core.
Vietato: domain -> homepage.
Consentito: domain -> domain (solo se necessario, evitare cicli).
shared non dipende da modules (evitiamo coupling).

Enforcement consigliato via eslint-plugin-boundaries:

// .eslintrc.cjs (estratto)
module.exports = {
plugins: ['boundaries'],
settings: {
'boundaries/elements': [
{ type: 'core', pattern: 'src/core/**' },
{ type: 'shared', pattern: 'src/shared/**' },
{ type: 'feature', pattern: 'src/modules/homepage/**' },
{ type: 'domain', pattern: 'src/modules/{match,league,team,player}/**' }
]
},
rules: {
'boundaries/element-types': ['error', {
default: 'allow',
rules: [
{ from: 'domain', to: ['feature'], disallow: true }, // domain ↛ feature
{ from: 'feature', to: ['feature'], allow: true },
{ from: 'feature', to: ['domain','shared','core'], allow: true },
{ from: 'shared', to: ['feature','domain'], disallow: true } // shared ↛ modules
]
}]
}
};

Esempio di mapping “thin screen” in app verso il modulo

// File: app/(tabs)/leagues.tsx
// Descrizione: Route file-based per la tab Leagues (schermo sottile).
// Responsabilità: Collegare il routing al componente di schermata del modulo.
// Utilizzo: Navigazione bottom tabs, carica la tab “Leagues”.

// Import librerie di base
import React from 'react';

// Import componenti/moduli interni
import { LeaguesScreen } from '@/modules/homepage/leagues/screens/LeaguesScreen';

// Import stili o tema
// (nessuno)

// Import helper/utilità
// (nessuno)

export default function LeaguesRoute() {
return <LeaguesScreen />;
}

E scheletro della “Screen” di tab con i commenti richiesti

// File: src/modules/homepage/leagues/screens/LeaguesScreen.tsx
// Descrizione: Schermata principale della tab “Leagues” nella homepage.
// Responsabilità: Orchestrare la UI della tab Leagues, comporre componenti (SearchBar, CompareTeams) e dati.
// Utilizzo: Invocata dal route file app/(tabs)/leagues.tsx.

// Import librerie di base
import React from 'react';
import { View } from 'react-native';

// Import componenti/moduli interni
import { LeaguesSearchBar } from '../components/LeaguesSearchBar/LeaguesSearchBar';
import { CompareTeams } from '../components/CompareTeams/CompareTeams';
import { useLeaguesData } from '../hooks/useLeaguesData';

// Import stili o tema
import { tokens } from '@/core/theme/tokens';

// Import helper/utilità
import { logger } from '@/core/logger/logger';

// Nome e ruolo: LeaguesScreen — orchestratore della tab Leagues.
// Quando viene usata: nella bottom-tab “Leagues”.
// Note tecniche: screen “contenitore” (thin logic), delega fetching e filtri agli hooks.
export function LeaguesScreen(): JSX.Element {
// Stato e variabili locali
const { data, isLoading, error } = useLeaguesData();

// Effetti (useEffect)
React.useEffect(() => {
if (error) {
logger.error('LeaguesScreen: fetch error', { error });
}
}, [error]);

// Handlers
// (eventuali callback per ricerca/filtri)

// Render JSX
return (
<View style={{ padding: tokens.spacing.md }}>
<LeaguesSearchBar />
<CompareTeams leagues={data ?? []} loading={isLoading} error={error} />
</View>
);
}

// Esportazioni: esportiamo la Screen perché usata dalla route app/(tabs)/leagues.tsx.
// Nota: rimossa l'export default per rispettare la policy di named exports nel src/.
export { LeaguesScreen };

Note puntuali su “compare-teams” e “search-bar”

Corretto tenerle dentro homepage/leagues/components: sono componenti specifici della tab.
Se in futuro SearchBar servirà altrove, la estrarremo in shared/components senza cambiare la UI.

Blueprint di un modulo

src/modules/<modulo>/

- components/ — UI del modulo (presentazionale o logica minima).
- hooks/ — hooks use-case specifici (es. useHomepageData).
- services/ — query/command verso Supabase/HTTP + adapters; include queryKeys.ts e zod schemas.
- constants/ — token specifici, limiti, id; niente hard-coded nei componenti.
- types/ — tipi del dominio del modulo (non globali).
- utils/ — funzioni pure del dominio.

Named exports ovunque. index.ts del modulo come barrel per l’API pubblica.

Standard di codice, TypeScript e commenti

TypeScript

- tsconfig: strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes, noImplicitOverride, noFallthroughCasesInSwitch, noUnusedLocals/Parameters.
- Alias import: @/ -> src.

ESLint & Prettier

- import/order (externals, internal alias @, relative).
- no default exports (vedi eccezioni sotto).
- prefer-const, no-var, eqeqeq, jsx-a11y per RN.
- Pre-commit: lint-staged (lint+format solo file modificati).
- Pre-push: test unitari rapidi.

Nota temporanea sullo stato delle regole (IMPORTANTE)

- Per rendere il refactor incrementale e ridurre il "rumore" iniziale, alcune regole di lint sono state temporaneamente downgradeate a `warn` nel repository locale (e.g. `react-native/no-inline-styles`, `react-native/no-color-literals`, `react-native/no-unused-styles`, e alcune regole `@typescript-eslint`).
- Questo cambio è provvisorio: DOPO il refactor modulo-per-modulo queste regole DEVONO tornare a `error` e la linting type-aware deve essere riattivata (ripristinare `parserOptions.project` in `.eslintrc.cjs`).

Come ripristinare (procedura consigliata)

1. Completare il refactor per il modulo interessato e assicurarsi che tutti i file del modulo passino i controlli locali.
2. Ripristinare le regole in `.eslintrc.cjs` (es. impostare `react-native/no-inline-styles: 'error'`, `react-native/no-color-literals: 'error'`, `@typescript-eslint/no-explicit-any: 'error'`).
3. Reintrodurre `parserOptions.project` in `.eslintrc.cjs` per abilitare il linting type-aware.
4. Eseguire in locale: `npm run typecheck` e `npm run lint -- --ext .ts,.tsx --max-warnings=0` e risolvere gli errori residui.
5. Creare una PR che documenti le modifiche e assegni reviewer (aggiungere riferimento a questo documento e al ticket di refactor).
6. Una volta approvata e mergiata la PR, aggiornare il changelog e rimuovere la nota temporanea da `.eslintrc.cjs` e da questo documento.

Motivazione

- L'approccio permette di fare progressi praticabili senza bloccare il flusso di lavoro con migliaia di errori legacy. Tuttavia il ripristino è cruciale per non degradare la qualità a lungo termine.

Commenti obbligatori per ogni file (stile “documentazione a blocchi”)
Intestazione file:
// File: <relative/path/file.tsx>
// Descrizione: <breve descrizione>
// Responsabilità: <ruolo del file>
// Utilizzo: <contesto d’uso>

Import in gruppi con commenti:
// Import librerie di base
// Import componenti/moduli interni
// Import stili o tema
// Import helper/utilità

Funzioni/componenti: indicare Nome e ruolo, Quando viene usata, Note tecniche (memo, fallback, edge cases).
Blocchi interni: // Stato e variabili locali // Effetti (useEffect) // Handlers // Render JSX
Export: spiegare cosa si esporta, perché pubblico e dove sarà usato.

Nessun hard-coded in componenti: spostare in constants/tokens.

Naming

- Componenti: PascalCase, file .tsx (es. PlayerCard.tsx).
- Hooks: useSomething.ts.
- Costanti: UPPER_SNAKE_CASE.
- Query keys: factory in queryKeys.ts.

Gestione env, segreti e configurazione

Ambienti e file

- .env.development, .env.staging, .env.production
- app.config.ts legge e valida env con Zod: build fallisce se manca un env richiesto (fail fast).
- In CI/EAS i segreti si impostano in Secrets (mai committare).

Variabili tipiche

- EXPO_PUBLIC_SENTRY_DSN
- EXPO_PUBLIC_POSTHOG_API_KEY
- EXPO_PUBLIC_SUPABASE_URL
- EXPO_PUBLIC_SUPABASE_ANON_KEY
- EXPO_PUBLIC_FEATURE_FLAGS_DEFAULT_JSON (fallback locale opzionale)

Token sensibili

- Access/refresh token e sessioni: Expo SecureStore.
- Preferenze non sensibili e cache: MMKV.

Esempio validazione env

```ts
// File: src/core/config/env.ts
import { z } from 'zod';

const envSchema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z.string().url(),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  EXPO_PUBLIC_POSTHOG_API_KEY: z.string().min(1),
  EXPO_PUBLIC_SENTRY_DSN: z.string().url().optional(),
  EXPO_PUBLIC_FEATURE_FLAGS_DEFAULT_JSON: z.string().optional(),
});

export const env = envSchema.parse(process.env);
```

Logging, error tracking e analytics

Sentry

- Cattura crash ed errori in produzione, breadcrumbs automatiche, source maps in EAS.

Logger centralizzato (no console in produzione)

```ts
// File: src/core/logger/logger.ts
// Descrizione: Logger centralizzato con livelli e integrazione Sentry.
// Responsabilità: Logging uniforme, masking PII, no console in prod.
// Utilizzo: import { logger } from '@/core/logger/logger';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';
const isProd = process.env.NODE_ENV === 'production';

export const logger = {
  debug: (...args: unknown[]) => {
    if (!isProd) console.debug('[D]', ...args);
  },
  info: (...args: unknown[]) => {
    if (!isProd) console.info('[I]', ...args);
  },
  warn: (...args: unknown[]) => {
    if (!isProd) console.warn('[W]', ...args);
  },
  error: (...args: unknown[]) => {
    /* invio a Sentry */ if (!isProd) console.error('[E]', ...args);
  },
};
```

In index.tsx di app-entry blocchiamo console.\* in prod reindirizzando verso logger o no-op.

Analytics: PostHog

- Wrapper typed con enum EventName e schema proprietà.
- Convenzione nomi eventi:
  - Namespace.Soggetto.Azione (es. Homepage.Search.Submitted).
  - Proprietà camelCase (es. teamId: string).

Eventi minimi

- App.Launched
- Auth.Login.Succeeded/Failed
- Match.Viewed
- Search.Submitted
- Feature.FlagEvaluated

Feature flags e Remote Config

- PostHog Flags per attivare/disattivare feature a runtime.
- Kill-switch: flag globale (es. feature:kill_switch:match_analysis).
- Fallback locale opzionale: `EXPO_PUBLIC_FEATURE_FLAGS_DEFAULT_JSON`.

Esempio rapido — disattivare/abilitare Compare Teams in sviluppo (PowerShell)

```powershell
# Disabilitare Compare Teams (kill-switch per feature)
$env:EXPO_PUBLIC_FEATURE_FLAGS_DEFAULT_JSON='{"feature:compare_teams:kill_switch": true}'; npm run start-clear

# Riabilitare (rimozione variabile e riavvio)
Remove-Item Env:EXPO_PUBLIC_FEATURE_FLAGS_DEFAULT_JSON -ErrorAction SilentlyContinue; npm run start-clear
```

Oppure in `.env.development`:

```
# Abilitato
EXPO_PUBLIC_FEATURE_FLAGS_DEFAULT_JSON={"feature:compare_teams:enabled": true}

# Disabilitato
EXPO_PUBLIC_FEATURE_FLAGS_DEFAULT_JSON={"feature:compare_teams:kill_switch": true}
```

Nota modulo Compare Teams

- La feature Compare Teams è stata estratta in un modulo dedicato: `src/modules/homepage/compare-teams` con wizard, resolver fixture e confronto ad-hoc.
- Le route in `app/` restano “thin” e delegano alle Screen del modulo.

Data fetching, stato e caching

TanStack Query

- QueryClient centralizzato, chiavi per modulo, persistenza opzionale in MMKV, retry/backoff.

Zustand

- Stato globale “non server”: UI state, preferenze, feature flags.
- Persist opzionale in MMKV.

Adapter layer e validazione

- Ogni response esterna:
  1. Validazione Zod (runtime).
  2. Adapter raw -> domain model.
  3. Tipi Supabase a compile-time.

Navigazione, route guards e validazione

expo-router

- app/(public) e app/(private) per separare aree con auth.
- Guards:
  - Provider/HOC per verificare Supabase auth e redirect.
  - Parametri route validati con Zod.

Esempio validazione parametri

```ts
// File: src/core/navigation/routeParams.ts
import { z } from 'zod';
export const MatchParams = z.object({ id: z.string().uuid() });
export type MatchParams = z.infer<typeof MatchParams>;
```

i18n (internazionalizzazione)

i18next

- Config in src/core/i18n.
- Tipi per le chiavi (niente stringhe “magiche”).
- Fallback locale default (it -> en).
- Convenzione chiavi: modulo.sezione.voce (es. homepage.header.title).

Performance e accessibilità

Performance

- Liste: wrapper unico in src/shared/list con FlashList come default, fallback sicuro.
- expo-image per caching immagini con placeholder e priorità.
- Memoization: React.memo/useMemo/useCallback dove ha senso (commentare perché).
- Evitare re-render e logica pesante nel render: pre-process nei hooks/services.

Accessibilità

- testID e accessibilityLabel coerenti.
- Supporto Dynamic Type dove possibile.
- Contrasti e touch target minimi rispettati.
- Checklist A11y nel template PR.

Testing e qualità

Strumenti

- Jest + React Native Testing Library per unit/UI.
- Detox graduale per E2E su flussi critici (login, ricerca, match).

Soglie

- Coverage target: 80% (Alpha: ≥70% iniziale).
- Test naming: <Componente>.test.tsx, <hook>.test.ts.
- Mock: msw per HTTP; adapter mock per Supabase in unit.

CI/CD, release e branching

GitHub Actions

- Workflow base (lint, typecheck, test, build).
- release-please per CHANGELOG/version bump.
- E2E su emulatore opzionale.

EAS Build/Update

- Canali: development, staging, production.
- OTA per patch JS rapide; build nativa per cambi SDK o binari.

Branching

- GitHub Flow (main protetto + feature branches).
- PR piccole, con checklist, CI verde.

Conventional Commits

- feat:, fix:, refactor:, docs:, chore:, test:, perf:, ci:
- scope = modulo/area (es. feat(homepage): ...).

Sicurezza e privacy (PII)

- Mai committare segreti (usare .env locale e Secrets in CI/EAS).
- Mascherare PII nei log (no email/token in chiaro).
- CODEOWNERS per review obbligatorie su cartelle critiche.
- Principio del privilegio minimo per chiavi Supabase/altro.

Documentazione in repository

- docs/ADR: ADR per scelte importanti (es. PostHog vs altre).
- docs/SUMMARY: sommario per recap refactor
- docs/TODO: reminder per modifiche extra refactor
- CONTRIBUTING.md: setup, comandi, regole PR.
- CODEOWNERS: responsabilità di revisione.
- Templates: issue e pull request.
- development-workflow.md: flussi locali ed EAS.

Checklist per refactor di un modulo

Per ogni modulo (es. homepage):

1. Analizzare file da refactorizzare. Spostare in src/modules/<modulo>/ splittando il file in più file per separazione responsabilità (components, hooks, services, constants, types, utils).
2. Eliminare hard-coded values; creare constants/tokens.
3. Aggiungere header comments e sezioni interne come da standard.
4. Tipizzare tutto (props, funzioni, response), abilitare Zod su input/response esterne.
5. Introdurre queryKeys e TanStack Query per fetching/caching.
6. Aggiungere test unitari minimi (componenti e hooks).
7. Aggiungere logging dove utile (errori, edge cases).
8. Collegare i componenti negli screen di app/ (thin screens).
9. i18n: spostare stringhe in file di traduzione.
10. Verificare performance (liste, memo), a11y, e copertura test.
11. Aggiornare docs se necessario.
12. PR con checklist completata.

Roadmap iniziale (Alpha) — dettagliata

Ambito refactor: TUTTE le sottocartelle di app/ saranno trattate (es. app/homepage/leagues, app/match/upcoming, app/league/[id], ecc.).

Fase 0 — Setup toolchain e base

- ESLint/Prettier strict, Husky + lint-staged.
- tsconfig con alias @.
- i18next, Zod, TanStack Query, Zustand, MMKV, SecureStore.
- Sentry + PostHog + logger centralizzato.
- QueryClient, env validation, app.config.ts con plugin sentry-expo.
- CI GitHub Actions (lint, typecheck, test).
- EAS channels (development/staging/production) e secrets.

Fase 1 — Refactor screens principali (thin screens)

- app/homepage (tutta la gerarchia: leagues, highlights, ecc.) → src/modules/homepage/...
- app/match (upcoming, details, stats) → src/modules/match/...
- app/league (listing, standings) → src/modules/league/...
- Spostamento logica in hooks/services, components presentazionali in shared se riusabili.

Fase 2 — i18n + constants/tokens

- Migrazione stringhe progressive per modulo.
- Eliminazione hard-coded values in favore di constants/tokens.

Fase 3 — Testing e analytics

- Test unitari minimi per components/hooks di homepage, match e league.
- Traction baseline: App.Launched, Match.Viewed, Search.Submitted.

Fase 4 — Performance e liste

- Wrapper lista unico (FlashList) e expo-image per immagini.
- Profiling e memoization nei punti caldi.

Fase 5 — E2E e flags

- Detox per flussi critici (login Supabase, navigazione, apertura match).
- Kill-switch feature flags su sezioni Alpha instabili.

Automazione e enforcement

GitHub Actions — CI minima

```yaml
# File: .github/workflows/ci.yml
name: CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run typecheck
      - run: npm run lint
      - run: npm test -- --ci --reporters=default --reporters=jest-junit
```

Release Please

```yaml
# File: .github/workflows/release-please.yml
name: Release Please
on:
  push:
    branches: [main]
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: google-github-actions/release-please-action@v4
        with:
          release-type: node
```

Husky + lint-staged

```json
// package.json (estratto)
{
  "scripts": {
    "prepare": "husky install",
    "lint": "eslint . --ext .ts,.tsx",
    "format": "prettier --write .",
    "typecheck": "tsc --noEmit"
  },
  "lint-staged": {
    "*.{ts,tsx,js,jsx,json,md}": ["eslint --fix", "prettier --write"]
  }
}
```

ESLint import/order + no default export con eccezioni

```js
// .eslintrc.cjs (estratto)
module.exports = {
  plugins: ['import'],
  rules: {
    'import/order': ['error', {
      'groups': ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
      'pathGroups': [{ pattern: '@/**', group: 'internal', position: 'after' }],
      'alphabetize': { order: 'asc', caseInsensitive: true },
      'newlines-between': 'always'
    }],
    'import/no-default-export': 'error'
  },
  overrides:
```
