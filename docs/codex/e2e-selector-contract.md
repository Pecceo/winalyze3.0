# E2E Selector Contract

Ultimo aggiornamento: 2026-05-03

Fonte: `docs/codex/e2e-release-roadmap.md`, `E2E-BUNDLE-03 Selector Contract`.

Questo registry elenca i selettori P0 da usare nei flow Maestro. I flow devono preferire questi `testID` a testi tradotti, label visuali o posizioni sullo schermo. I selettori dinamici usano l'id dati seedato, ad esempio `matchday.card.<matchId>`.

## Screen Roots

Auth:

- `screen.auth.login`
- `screen.auth.register`
- `screen.auth.forgotPassword`
- `screen.auth.resetPassword`
- `screen.auth.legal.<terms|privacy|responsibleGaming>`

Homepage:

- `screen.home.today`
- `screen.home.duels`
- `screen.home.duelsAdhoc`
- `screen.home.leagues`
- `screen.home.winai`
- `screen.home.price`
- `screen.account`

Detail routes:

- `screen.league`
- `screen.match`
- `screen.team`
- `screen.player`

League tabs:

- `screen.league.matchday`
- `screen.league.standings`
- `screen.league.statistics`
- `screen.league.teams`
- `screen.league.performance`
- `screen.league.referee`
- `screen.league.research`
- `screen.league.predictions`
- `screen.league.quotes`

Match tabs:

- `screen.match.compare`
- `screen.match.analysis`
- `screen.match.officials`
- `screen.match.combinedFormations`
- `screen.match.events`
- `screen.match.statistics`
- `screen.match.formations`
- `screen.match.coordinates`

Team tabs:

- `screen.team.overview`
- `screen.team.matches`
- `screen.team.statistics`
- `screen.team.roster`
- `screen.team.formations`

Player tabs:

- `screen.player.synopsis`
- `screen.player.statistics`
- `screen.player.form`

## Navigation Tabs

Homepage bottom tabs:

- `tab.home.today`
- `tab.home.duels`
- `tab.home.leagues`
- `tab.home.winai`
- `tab.home.account`

League top tabs:

- `tab.league.matchday`
- `tab.league.standings`
- `tab.league.statistics`
- `tab.league.teams`
- `tab.league.performance`
- `tab.league.referee`
- `tab.league.research`
- `tab.league.predictions`
- `tab.league.quotes`

Match top tabs:

- `tab.match.compare`
- `tab.match.analysis`
- `tab.match.headToHead`
- `tab.match.officials`
- `tab.match.combinedFormations`
- `tab.match.events`
- `tab.match.statistics`
- `tab.match.formations`
- `tab.match.coordinates`

Team top tabs:

- `tab.team.overview`
- `tab.team.matches`
- `tab.team.statistics`
- `tab.team.roster`
- `tab.team.formations`

Player top tabs:

- `tab.player.synopsis`
- `tab.player.statistics`
- `tab.player.form`

## Auth Critical Actions

Login:

- `auth.login.emailInput`
- `auth.login.passwordInput`
- `auth.login.passwordVisibility`
- `auth.login.forgotPasswordLink`
- `auth.login.submit`
- `auth.login.biometric`
- `auth.login.registerLink`

Register:

- `auth.register.emailInput`
- `auth.register.usernameInput`
- `auth.register.birthDateSelect`
- `auth.register.birthDateModal`
- `auth.register.birthDateConfirm`
- `auth.register.countrySelect`
- `auth.register.countryModal`
- `auth.register.countryOption.<countryId>`
- `auth.register.passwordInput`
- `auth.register.passwordVisibility`
- `auth.register.confirmPasswordInput`
- `auth.register.confirmPasswordVisibility`
- `auth.register.legalConsent`
- `auth.register.termsLink`
- `auth.register.privacyLink`
- `auth.register.responsibleGamingLink`
- `auth.register.submit`
- `auth.register.loginLink`

Recovery:

- `auth.forgotPassword.emailInput`
- `auth.forgotPassword.submit`
- `auth.resetPassword.passwordInput`
- `auth.resetPassword.confirmPasswordInput`
- `auth.resetPassword.submit`
- `auth.resetPassword.backToLogin`

## Discovery And Lists

Homepage:

- `home.header.account`
- `home.leagues.scroll`
- `home.league.<leagueId>`
- `home.favoriteLeague.<leagueId>`
- `country-header-<countryKey>`
- `country-league-row-<leagueId>`
- `home.searchResult.<type>.<id>`

Today:

- `today-scroll`
- `section-<leagueId>`
- `match-card-<matchId>`

League:

- `matchday.roundSelector`
- `matchday.roundOption.<round>`
- `matchday.headerForMatch.<matchId>`
- `matchday.card.<matchId>`
- `standings.viewMode`
- `standings.viewMode.<compact|full>`
- `standings.row.<teamId>`
- `teams.carousel`
- `team-hero-<teamId>`
- `team-thumb-<teamId>`
- `league.statistics.viewMode`
- `league.statistics.viewMode.<teams|players>`
- `league.statistics.category.<teams|players>.<field>`
- `league.statistics.team.<teamId>`
- `league.statistics.player.<playerId>`
- `league.performance.viewMode`
- `league.performance.viewMode.<generale|casa|trasferta>`
- `league.performance.team.<teamId>`
- `league.referee.viewMode`
- `league.referee.viewMode.<discipline|results>`
- `league.research.player.<playerId>`
- `referee-row-<refereeId>`

Predictions and quotes:

- `predictions.roundSelector`
- `predictions.roundOption.<round>`
- `predictions.fixtureList`
- `predictions-card-<fixtureId>`
- `predictions-toggle-<fixtureId>`
- `predictions-list.<fixtureId>`
- `prediction-item-<predictionId>`
- `card-match`
- `match-<matchId>`
- `card-category`
- `category-<category>`
- `card-market`
- `market-<marketId>`
- `odd-<oddId>`
- `quotes.resetAll`

Team and player:

- `team.matches.card.<matchId>`
- `team.roster.player.<playerId>`
- `team.roster.coach`
- `player.form.matchList`
- `player.form.match.<matchId>`

## Account

Account chrome:

- `account.back`
- `account.home`
- `account.scroll`
- `account.preferences.save`
- `account.logout`

Preferences and security:

- `account.theme.toggle`
- `account.language.open`
- `account.language.options`
- `account.language.option.<locale>`
- `account.biometric.toggle`
- `account.menu.change-password`
- `account.menu.change-email`
- `account.menu.backup-codes`
- `account.menu.delete-account`

Legal:

- `account.legal.terms`
- `account.legal.privacy`
- `account.legal.responsible`

Modals:

- `account.changeEmail.modal`
- `change-email-input`
- `change-email-submit`
- `account.changePassword.modal`
- `change-password-input`
- `change-password-confirm-input`
- `change-password-submit`
- `account.backupCodes.modal`
- `account.backupCodes.regenerate`
- `account.delete.modal`
- `account.delete.confirmationInput`
- `account.delete.publicPage`
- `delete-account-submit`

## Contractual States

Every P0 surface has one or more state selectors:

- Loading: `screen.<surface>.loading`
- Error: `screen.<surface>.error`
- Empty: `screen.<surface>.empty`
- Disabled/unavailable where applicable: `screen.<surface>.disabled` or `screen.<surface>.unavailable`

Flow authors should assert one of success, empty, error, disabled, or unavailable instead of waiting indefinitely for a list item.
