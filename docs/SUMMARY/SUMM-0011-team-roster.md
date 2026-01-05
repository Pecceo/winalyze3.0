# SUMM-0011 — Team Roster refactor

- Creato modulo `src/modules/team/roster` (screens, components, hooks, services, constants, types).
- Feature flag guard e analytics `Team.Roster.*`.
- i18n chiavi aggiunte `team.roster.*`.
- Migrazione util: `formatPlayerName` e `translateCountryName` → `src/shared`.
- UI: VirtualList, StyleSheet, tokens.
- Aggiunti tsconfig/eslint override e CI per il modulo.
- Test: service `getRoster` e hook `useRoster`, component `RosterCard`.
