# League Surface Polish Design

## Objective

Apply the approved visual and behavioral cleanup across the league header, homepage favorites,
account, research, quotes, standings, statistics, referee, and matchday modules without changing
database schemas or unrelated navigation behavior.

## Global Constraints

- Preserve all unrelated user changes already present in the working tree.
- Follow the existing Expo, React Native, theme, localization, and module-test conventions.
- Use transparent card wrappers without tint, outline, shadow, or glow where transparency was
  requested.
- Keep changes local to the affected modules; do not add new dependencies or database migrations.
- Add regression coverage before production changes and verify each affected module.

## League Header and Favorite Leagues

`src/app-lib/league/LeagueHeader.tsx` will retain the existing logo dimensions and alignment while
removing the opaque white background from the logo wrapper. Loading skeleton behavior remains
unchanged.

The favorite-league carousel will render the league image directly inside the existing carousel
card. The white `logoPlate` wrapper and its shadow will be removed, leaving only the league logo.

The season progress detail will replace `played/total partite` with the rounded completion
percentage calculated from the same clamped ratio that controls the progress bar. When an ending
date exists and the season is not complete, the right-side detail remains in the form
`37% · fine 30 nov`. A completed season continues to show `Stagione conclusa`.

## Account

The profile header will stop rendering subscription-plan information. `ProfileHeaderCard` will no
longer accept a plan name or import the crown icon and plan-specific styling. `AccountScreen` will
stop executing the plan-name query and will no longer pass plan data into the card. Existing plan
services remain untouched because they may have consumers outside this surface.

## Research

The filter wrapper and every result-card wrapper will be visually transparent. Their surface
background, outline, and wrapper shadow will be removed while preserving spacing, inner controls,
badges, and tap targets.

Changing `leagueId` or `seasonId` will clear the submitted search snapshot and close match- or
season-scoped modals so results from the previous competition cannot remain visible. The selected
category, position, and filter values remain available for a new search.

## Quotes

The quotes route will derive whether the selected season is finished from the league context. A
season is finished when at least one reliable signal applies:

- the selected season option is historical;
- played matches have reached the known total;
- the season ending date has passed.

`QuotesScreen` will receive this state explicitly. When there are no matches and the season is
finished, it will render a dedicated localized message explaining that the season is over and no
further matches can be available. This terminal state will not render the retry CTA. Empty current
seasons and technical errors keep their existing retry behavior.

## Standings

The official `position` remains authoritative when supplied. When it is missing, as confirmed for
the Serie A rows, the default ordering will use:

1. points descending;
2. goal difference descending;
3. goals scored descending;
4. team name ascending as the final deterministic tie-break.

Fallback display positions will be assigned from this normalized order, preventing the current
alphabetical table.

The general table will expose the compact columns `G`, `V`, `N`, `P`, `GF`, `GS`, and `Pt`.
`Forma` and `DR` will be removed from the general view to preserve readable team names without
horizontal scrolling. Home and away rows will carry their own goals-for and goals-against values so
the same statistical contract remains available in derived views.

## Statistics

The player or team image inside each podium circle will receive a slightly larger inset. The outer
circle, medal border, podium proportions, and non-podium rows remain unchanged.

## Referee

The league-average wrapper and referee ranking-row wrappers will become transparent and borderless.
Metric chips, result bars, comparison markers, and small semantic chips remain intact because they
communicate selection or data rather than acting as card surfaces.

A `Minimo partite giocate` horizontal slider will be placed between the metric chips and the league
average. It will mirror the Research slider interaction and use the integer range 1 through 10,
defaulting to 1. The filter affects only visible ranking rows; the league-average calculation
continues to include every referee so its meaning remains stable. If the filter removes every row,
the controls remain visible and an inline empty state explains the active threshold.

## Matchday

The round subtitle will contain only the localized date range, with no match count:

- same day: `23 maggio`;
- same month: `23 – 25 maggio`;
- different months: `30 aprile – 2 maggio`.

A dedicated locale-aware formatter will handle Italian, English, German, French, Spanish, and
Portuguese output and invalid-date fallback behavior.

## Testing and Verification

Each behavioral change will begin with a failing regression test. Coverage will include:

- transparent logo wrappers and percentage progress;
- favorite logo without a white plate;
- absence of the account plan;
- Research transparency and competition-change reset;
- ended-season Quotes copy without retry;
- missing-position standings order and the new statistics columns;
- podium image inset;
- Referee transparency and minimum-match filtering;
- localized Matchday range formatting without match count.

After focused red-green cycles, run the affected module verification commands, the shared league
header and homepage tests, TypeScript checking, and a final scoped diff review. Any unrelated
pre-existing failures will be reported separately rather than hidden or rewritten.
