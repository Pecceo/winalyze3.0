# Promemoria Logging & Analytics — Leagues/Teams

Obiettivo: standardizzare logging e tracciamento analytics nel modulo Leagues/Teams, assicurando messaggi coerenti e utili.

## Convenzioni

- Nomi evento (analytics): prefisso con dominio e azione
  - `Leagues.Teams.Opened`
  - `Leagues.Teams.Fetch.Success`
  - `Leagues.Teams.Fetch.Empty`
  - `Leagues.Teams.Fetch.Error`
  - `Leagues.Teams.Navigate.Team`
- Logger: livelli coerenti
  - `info` per start/success
  - `warn` per empty/non‑critical
  - `error` per errori
- Payload minimi
  - Sempre includere `leagueId`
  - Per success: `ms`, `count`
  - Per error: `ms`, `message`

## Esempi pratici

Nel hook `useTeams`:

```ts
// onSuccess
logger.info('Leagues.Teams.Fetch.Success', { leagueId, ms, count: data.length });
track('Leagues.Teams.Fetch.Success', { leagueId, ms, count: data.length });

if (data.length === 0) {
  logger.warn('Leagues.Teams.Fetch.Empty', { leagueId, ms });
  track('Leagues.Teams.Fetch.Empty', { leagueId, ms });
}

// onError
logger.error('Leagues.Teams.Fetch.Error', { leagueId, ms, error });
track('Leagues.Teams.Fetch.Error', { leagueId, ms, message: error.message });
```

Nel screen `TeamsScreen`:

```ts
useEffect(() => {
  track('Leagues.Teams.Opened', { leagueId });
}, [leagueId]);

onTeamPress={(id) => {
  track('Leagues.Teams.Navigate.Team', { leagueId, teamId: id });
  router.push(`/team/${id}`);
}}
```

## Integrazione Analytics (PostHog-ready)

Il wrapper `src/core/analytics` espone `setAnalyticsClient`:

```ts
import PostHog from 'posthog-react-native';
import { setAnalyticsClient } from '@/core/analytics';

const posthog = new PostHog('PH_PROJECT_KEY', { host: 'https://eu.posthog.com' });
setAnalyticsClient({
  capture: (event, properties) => posthog.capture(event, properties),
  identify: (id, props) => posthog.identify(id, props),
});
```

Le chiamate `track(event, props)` delegano automaticamente a PostHog se configurato; in dev, senza client, loggano su console.

## Feature Flags remoti (facoltativo)

`src/core/flags` consente un bind ad un provider di flag (es. PostHog):

```ts
import { bindRemoteFlagGetter } from '@/core/flags';

bindRemoteFlagGetter((key) => posthog.getFeatureFlag?.(key) as any);
```

Il resolver remoto viene consultato solo se non esiste un override locale. Mantenere le chiavi:

- `feature:kill_switch:global`
- `feature:leagues_teams:enabled`
- `feature:leagues_teams:kill_switch`

## Checklist rapida

- [ ] Log in `onSuccess`/`onError` (no duplicati in useEffect)
- [ ] Eventi analytics con payload minimi e coerenti
- [ ] Errori: surface user‑facing + raw error per telemetria
- [ ] Flag: fallback locale, opzionale getter remoto
