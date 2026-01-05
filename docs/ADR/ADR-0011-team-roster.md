# ADR-0011 — Team Roster module

Decision: Implementato modulo `src/modules/team/roster` con pattern standard (Query v5, Zod, i18n, analytics, flags) e route thin.

Context:

- Legacy `app/team/components/PlayerCard.tsx` e `app/team/[id].tsx` erano monolitici e con dipendenze incrociate.
- Necessità di tab "Rosa" performante con lista virtualizzata e caching.

Options considered:

- Continuare in app/\*: scartato per mancanza di separazione.
- Modulo dedicato in src/modules: scelto.

Consequences:

- Schermi in app/ restano sottili.
- Aggiunte chiavi i18n `team.roster.*`, analytics `Team.Roster.*`, flag `isTeamRosterEnabled`.
- Lista con VirtualList condivisa.

Follow-ups:

- Spostati util comuni in `src/shared` (formatPlayerName, translateCountryName).
- Aggiunta CI per modulo, TSConfig e lint overrides.
- Test base per service e hook.
