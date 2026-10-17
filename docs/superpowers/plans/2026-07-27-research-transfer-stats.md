# Research Transfer and Stats Reliability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Research statistics season-wide across transfers, render correct club and match context, restore modal scrolling, and remove the player-highlight RPC timeout.

**Architecture:** `search_research_players` remains the single Research read model, but aggregates one row per player/league/season and returns explicit current, previous, and match-specific team facts. The React Native domain mapper and result card consume that factual contract. A separate migration rewrites `get_player_rank_facts` with typed metric expansion and exact-season filtering while preserving its public API.

**Tech Stack:** PostgreSQL 17/Supabase migrations, TypeScript, React Native/Expo, TanStack Query, Zod, Jest and Testing Library.

## Global Constraints

- A transfer never resets matches, minutes, droughts, or category averages inside one league and season.
- Category averages are calculated from season totals divided by season appearances, with a matches-weighted fallback only when totals are absent.
- Current and previous club names must remain readable and must not share horizontal space with the pressure badge.
- Last-event and next-match rows must show opponent name and localized date.
- Do not increase PostgreSQL or API statement timeouts.
- Preserve the public `get_player_rank_facts` arguments and return contract.
- Preserve unrelated working-tree files `.superdesign/` and `WINAI_FRONTEND_HANDOFF.md`.
- Add no dependency.

---

### Task 1: Extend the Research domain contract

**Files:**

- Modify: `src/modules/leagues/research/types/index.ts`
- Modify: `src/modules/leagues/research/services/queries.ts`
- Test: `src/modules/leagues/research/__tests__/queries.spec.ts`

**Interfaces:**

- Produces: `ResearchPlayer.currentTeam`, `ResearchPlayer.previousTeam`, and `ResearchPlayer.teamHistory`.
- Produces: `ResearchMatch.playerTeamId: number | null`.
- Consumes later: `ResearchResultCard` uses match-specific team identity to resolve the opponent.

- [ ] **Step 1: Write failing mapper tests**

Extend `createRpcRow` with:

```ts
previous_team_id: 1123,
previous_team_name: 'Hellas Verona',
previous_team_logo_url: 'hellas-logo',
team_history: [
  { id: 1123, name: 'Hellas Verona', logo_url: 'hellas-logo' },
  { id: 597, name: 'Napoli', logo_url: 'napoli-logo' },
],
last_player_team_id: 1123,
next_player_team_id: 597,
```

Assert one RPC row maps to:

```ts
expect(results[0]).toMatchObject({
  player: {
    currentTeam: { id: 597, name: 'Napoli' },
    previousTeam: { id: 1123, name: 'Hellas Verona' },
    teamHistory: [
      { id: 1123, name: 'Hellas Verona' },
      { id: 597, name: 'Napoli' },
    ],
  },
  lastMatch: { playerTeamId: 1123 },
  nextMatch: { playerTeamId: 597 },
});
```

Replace the obsolete “keep highest category average” test with a safety-net test that repeated
player IDs keep the first canonical season-wide row and log a warning, because the SQL contract
must now return one row per player.

- [ ] **Step 2: Run the mapper test and confirm RED**

Run:

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/research/__tests__/queries.spec.ts
```

Expected: FAIL because history fields and `playerTeamId` do not exist.

- [ ] **Step 3: Implement the typed mapper**

Add:

```ts
export type ResearchTeamHistoryItem = ResearchTeam;

export type ResearchMatch = {
  id: number;
  date: string | null;
  home: ResearchTeam | null;
  away: ResearchTeam | null;
  playerTeamId: number | null;
};

export type ResearchPlayer = {
  id: number;
  name: string;
  photoUrl: string;
  team: ResearchTeam | null; // compatibility alias for currentTeam
  currentTeam: ResearchTeam | null;
  previousTeam: ResearchTeam | null;
  teamHistory: ResearchTeamHistoryItem[];
};
```

Validate `team_history` with a Zod array of `{ id, name, logo_url }`, validate the previous-team
and match-team columns, and pass `playerTeamId` into `toMatch`. Keep `player.team` equal to
`currentTeam` for existing modal/navigation consumers.

Deduplicate only as a defensive fallback:

```ts
if (byPlayer.has(item.player.id)) {
  logger.warn(`[${SCOPE}] duplicate canonical player row`, { playerId: item.player.id });
  continue;
}
byPlayer.set(item.player.id, item);
```

- [ ] **Step 4: Run the mapper test and confirm GREEN**

Run the command from Step 2. Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/modules/leagues/research/types/index.ts src/modules/leagues/research/services/queries.ts src/modules/leagues/research/__tests__/queries.spec.ts
git commit -m "refactor: model research transfer history"
```

---

### Task 2: Aggregate Research facts across transferred clubs

**Files:**

- Create: `supabase/migrations/20260727190000_research_season_transfer_scope.sql`
- Test: `src/modules/leagues/research/__tests__/queries.spec.ts`

**Interfaces:**

- Consumes: existing RPC name and arguments `search_research_players(...)`.
- Produces: one row per player with current/previous/history and match-specific team columns from Task 1.

- [ ] **Step 1: Add a failing SQL-contract assertion**

In `queries.spec.ts`, read the new migration and assert it contains the season-wide invariants:

```ts
const sql = readFileSync(
  join(process.cwd(), 'supabase/migrations/20260727190000_research_season_transfer_scope.sql'),
  'utf8',
);
expect(sql).toContain('sum(pgs.matches_played)');
expect(sql).toContain('sum(pgs.total_shots_on_target)');
expect(sql).toContain('psm.player_team_id');
expect(sql).toContain('team_history');
expect(sql).toContain('last_player_team_id');
expect(sql).not.toContain('partition by ep.player_id, ep.team_id');
```

- [ ] **Step 2: Run the test and confirm RED**

Run the Task 1 Jest command. Expected: FAIL because the migration does not exist.

- [ ] **Step 3: Create the migration**

Drop and recreate the existing function in one migration transaction because PostgreSQL cannot
change a `RETURNS TABLE` signature in place.

Build these CTEs:

```sql
pgs_scope as (
  select pgs.*
  from public.player_general_stats pgs
  where pgs.league_id = search_research_players.league_id
    and (search_research_players.season_id is null
      or pgs.season_id = search_research_players.season_id)
),
season_players as (
  select
    pgs.player_id,
    sum(pgs.matches_played)::integer as matches_played,
    coalesce(
      sum(pgs.total_shots_on_target)::numeric / nullif(sum(pgs.matches_played), 0),
      sum(pgs.shots_on_target_avg * pgs.matches_played)
        / nullif(sum(pgs.matches_played), 0)
    ) as shots_on_target_avg,
    coalesce(
      sum(pgs.total_shots_total)::numeric / nullif(sum(pgs.matches_played), 0),
      sum(pgs.shots_total_avg * pgs.matches_played)
        / nullif(sum(pgs.matches_played), 0)
    ) as shots_total_avg,
    coalesce(
      sum(pgs.total_fouls)::numeric / nullif(sum(pgs.matches_played), 0),
      sum(pgs.fouls_avg * pgs.matches_played)
        / nullif(sum(pgs.matches_played), 0)
    ) as fouls_avg,
    coalesce(
      sum(pgs.total_tackles)::numeric / nullif(sum(pgs.matches_played), 0),
      sum(pgs.tackles_avg * pgs.matches_played)
        / nullif(sum(pgs.matches_played), 0)
    ) as tackles_avg
  from pgs_scope pgs
  group by pgs.player_id
)
```

Build `played_stats` from final fixtures and `player_stats_match`, carrying
`psm.player_team_id`. Use `lineups.team_id` only when the stats row lacks a team. Keep the event
streak partitioned by `player_id` only.

Build an ordered distinct history from played fixture dates. Resolve current team from
`players.team_id` when present in the history, otherwise the latest history item, and resolve the
previous team as the latest different item. Return:

```sql
team_id, team_name, team_logo_url,
previous_team_id, previous_team_name, previous_team_logo_url,
team_history,
last_player_team_id,
next_player_team_id
```

Use `season_players.matches_played >= min_matches` and the aggregated category average for
`avg_threshold`. Preserve current event expressions, final-status checks, date ordering, limit,
grants, stable language, and `search_path = public`.

- [ ] **Step 4: Run the contract test and confirm GREEN**

Run the Task 1 Jest command. Expected: PASS.

- [ ] **Step 5: Validate the migration on a Supabase development branch or local reset**

Preferred development branch:

```text
Apply 20260727190000_research_season_transfer_scope.sql, then call
search_research_players(384, 25533, 27, 'inceppato', 5, 1, 6, 100).
```

Expected:

- Giovane is absent at average threshold 1;
- at threshold 0.8, Giovane has `delay_matches = 19`;
- current team is Napoli and previous team is Hellas Verona;
- the result contains one Giovane row.

- [ ] **Step 6: Commit**

```powershell
git add supabase/migrations/20260727190000_research_season_transfer_scope.sql src/modules/leagues/research/__tests__/queries.spec.ts
git commit -m "fix: aggregate research across transfers"
```

---

### Task 3: Render readable club and match context

**Files:**

- Modify: `src/modules/leagues/research/components/ResearchResultCard.tsx`
- Modify: `src/modules/leagues/research/i18n/{de,en,es,fr,it,pt}.json`
- Test: `src/modules/leagues/research/__tests__/ResearchScreen.test.tsx`

**Interfaces:**

- Consumes: `currentTeam`, `previousTeam`, and `ResearchMatch.playerTeamId` from Task 1.

- [ ] **Step 1: Write failing card assertions**

Update the sample result to Hellas → Napoli and assert:

```ts
expect(getByText('Attuale')).toBeTruthy();
expect(getByText('Napoli')).toBeTruthy();
expect(getByText('Precedente')).toBeTruthy();
expect(getByText('Hellas Verona')).toBeTruthy();
expect(getByText(/Fiorentina.*31 gen/)).toBeTruthy();
expect(getByText(/Bologna.*11 mag/)).toBeTruthy();
```

Flatten `league.research.average.1` and assert its `backgroundColor` is transparent. Assert both
team rows live outside the pressure badge container by their dedicated test IDs.

- [ ] **Step 2: Run the screen test and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/research/__tests__/ResearchScreen.test.tsx
```

Expected: FAIL for missing history rows, readable match copy, and average test ID.

- [ ] **Step 3: Implement the card layout**

Use match-specific opponent resolution:

```ts
const opponent = opponentOf(match, match.playerTeamId);
```

Render a dedicated history block below the header:

```tsx
<TeamIdentityRow label={lr('team.current', 'Attuale')} team={player.currentTeam} />;
{
  player.previousTeam ? (
    <TeamIdentityRow label={lr('team.previous', 'Precedente')} team={player.previousTeam} />
  ) : null;
}
```

Move the Stats CTA below the two full-width match rows. Give the average container
`testID={'league.research.average.' + player.id}` and
`backgroundColor: theme.colors.transparent`.

Build last-event label with interpolation:

```ts
lr('match.lastEvent', 'Ultimo {{event}}', { event: eventLabel });
```

Use the existing locale-aware short-date formatter, opponent logo, opponent name, and date in one
text node with `numberOfLines={2}`.

- [ ] **Step 4: Add all six translations**

Add `team.current`, `team.previous`, and `match.lastEvent` in Italian, English, German, French,
Spanish, and Portuguese. Preserve interpolation token `{{event}}`.

- [ ] **Step 5: Run the Research tests and confirm GREEN**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/research/__tests__
```

Expected: all Research suites PASS.

- [ ] **Step 6: Commit**

```powershell
git add src/modules/leagues/research/components/ResearchResultCard.tsx src/modules/leagues/research/i18n src/modules/leagues/research/__tests__/ResearchScreen.test.tsx
git commit -m "feat: clarify research transfer context"
```

---

### Task 4: Restore Research Stats modal scrolling

**Files:**

- Modify: `src/modules/leagues/research/components/ResearchSeasonStatsModal.tsx`
- Test: `src/modules/leagues/research/__tests__/ResearchScreen.test.tsx`

**Interfaces:**

- Produces: backdrop press target independent from the statistics card and scroll responder.

- [ ] **Step 1: Write the failing modal hierarchy test**

After opening the Stats modal, assert:

```ts
const scroll = getByTestId('league.research.seasonStats.content');
expect(scroll.props.nestedScrollEnabled).toBe(true);
expect(getByTestId('league.research.seasonStats.card').type).toBe(View);
expect(getByTestId('league.research.seasonStats.backdropPress')).toBeTruthy();
```

Press the isolated backdrop and assert the modal closes; press the card and assert it remains.

- [ ] **Step 2: Run the test and confirm RED**

Run the ResearchScreen command from Task 3. Expected: FAIL.

- [ ] **Step 3: Replace the responder hierarchy**

Render:

```tsx
<Modal transparent animationType="fade" visible>
  <View style={styles.backdrop} testID="league.research.seasonStats.backdrop">
    <BlurView pointerEvents="none" intensity={25} tint="dark" style={styles.blur} />
    <Pressable
      accessibilityRole="button"
      onPress={onClose}
      style={StyleSheet.absoluteFill}
      testID="league.research.seasonStats.backdropPress"
    />
    <View style={styles.card} testID="league.research.seasonStats.card">
      {/* close button, title, state */}
      <ScrollView
        nestedScrollEnabled
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        testID="league.research.seasonStats.content"
      >
        {/* filters and StatsTable */}
      </ScrollView>
    </View>
  </View>
</Modal>
```

Remove both wrapping `Pressable` containers that formerly enclosed the scroll view.

- [ ] **Step 4: Run the Research tests and confirm GREEN**

Run all Research tests. Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/modules/leagues/research/components/ResearchSeasonStatsModal.tsx src/modules/leagues/research/__tests__/ResearchScreen.test.tsx
git commit -m "fix: restore research stats scrolling"
```

---

### Task 5: Replace JSON ranking with typed metrics

**Files:**

- Create: `supabase/migrations/20260727193000_player_rank_facts_typed_metrics.sql`
- Modify: `src/modules/player/statistics/__tests__/usePlayerStatHighlights.hook.test.ts`

**Interfaces:**

- Preserves: `get_player_rank_facts(integer, integer, integer, text, boolean, boolean, integer)`.
- Preserves: returned metric keys, rank direction, sample size, scope, and grants.

- [ ] **Step 1: Add a failing migration-contract test**

Read the migration and assert:

```ts
expect(sql).toContain('cross join lateral');
expect(sql).toContain('stats.league_id = $1');
expect(sql).toContain('stats.season_id = $2');
expect(sql).not.toContain('to_jsonb');
expect(sql).not.toContain('metric_scope');
expect(sql).toContain(\"('passes', stats.passes\");
expect(sql).toContain('grant execute on function public.get_player_rank_facts');
```

Keep the existing hook RPC contract test unchanged.

- [ ] **Step 2: Run the hook test and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/player/statistics/__tests__/usePlayerStatHighlights.hook.test.ts
```

Expected: FAIL because the migration is absent.

- [ ] **Step 3: Implement the typed function**

Keep the whitelisted `source_table` and suffix selection. Construct one of four explicit typed
metric `VALUES` lists for avg/per90 and goalkeeper/non-goalkeeper. Use the following complete
UI-key/database-key/direction mapping:

| UI base                      | Database base                | Direction | Goalkeeper |
| ---------------------------- | ---------------------------- | --------- | ---------- |
| `shots_total`                | `shots_total`                | higher    | no         |
| `shots_on_target`            | `shots_on_target`            | higher    | no         |
| `shots_off_target`           | `shots_off_target`           | higher    | no         |
| `key_passes`                 | `key_passes`                 | higher    | no         |
| `accurate_passes`            | `accurate_passes`            | higher    | no         |
| `accurate_passes_percentage` | `accurate_passes_percentage` | higher    | no         |
| `passes`                     | `passes`                     | higher    | no         |
| `passes_in_final_third`      | `passes_in_final_third`      | higher    | no         |
| `dribble_attemps`            | `dribble_attempts`           | higher    | no         |
| `successful_dribbles`        | `successful_dribbles`        | higher    | no         |
| `dribbled_past`              | `dribbled_past`              | lower     | no         |
| `interceptions`              | `interceptions`              | higher    | no         |
| `tackles`                    | `tackles`                    | higher    | no         |
| `tackles_won`                | `tackles_won`                | higher    | no         |
| `tackles_won_percentage`     | `tackles_won_percentage`     | higher    | no         |
| `total_duels`                | `total_duels`                | higher    | no         |
| `duels_won`                  | `duels_won`                  | higher    | no         |
| `duels_lost`                 | `duels_lost`                 | lower     | no         |
| `areals_won`                 | `aerials_won`                | higher    | no         |
| `areals_lost`                | `aerials_lost`               | lower     | no         |
| `areals_won_percentage`      | `aerials_won_percentage`     | higher    | no         |
| `fouls`                      | `fouls`                      | lower     | no         |
| `fouls_drawn`                | `fouls_drawn`                | higher    | no         |
| `long_balls`                 | `long_balls`                 | higher    | no         |
| `long_balls_won`             | `long_balls_won`             | higher    | no         |
| `long_balls_percentage`      | `long_balls_won_percentage`  | higher    | no         |
| `backward_passes`            | `backward_passes`            | lower     | no         |
| `possession_lost`            | `possession_lost`            | lower     | no         |
| `ball_recovery`              | `ball_recovery`              | higher    | no         |
| `saves`                      | `saves`                      | higher    | yes        |

Append `_avg` or `_per90` to both UI and database bases. The dynamic SQL must filter before
expansion:

```sql
from public.%I stats
cross join lateral (
  values
    ('shots_total_avg', stats.shots_total_avg, 'higher', false),
    ('shots_on_target_avg', stats.shots_on_target_avg, 'higher', false),
    ('passes_avg', stats.passes_avg, 'higher', false),
    ('backward_passes_avg', stats.backward_passes_avg, 'lower', false),
    ('possession_lost_avg', stats.possession_lost_avg, 'lower', false),
    ('saves_avg', stats.saves_avg, 'higher', true)
) metric(metric_key, metric_value, direction, is_goalkeeper_metric)
where stats.league_id = $1
  and ($2 is null or stats.season_id = $2)
  and (not metric.is_goalkeeper_metric or $5)
  and metric.metric_value is not null
  and (metric.direction = 'lower' or metric.metric_value > 0)
```

The displayed excerpt illustrates the avg branch; generate all 30 rows from the complete mapping
table above and generate the per90 branch by applying `_per90`. Rank with the existing
deterministic order and filter the target player/top limit after the window calculation. Do not
fall back to other seasons when `p_season_id` is supplied.

- [ ] **Step 4: Run the hook test and confirm GREEN**

Run the Step 2 command. Expected: PASS.

- [ ] **Step 5: Apply and benchmark on a development database**

Execute representative calls for:

- `all` avg, Giovane, Serie A 2025/26;
- `home` and `away`;
- `all` per90;
- one goalkeeper with `p_is_goalkeeper = true`.

For Giovane run:

```sql
explain (analyze, buffers, format json)
select *
from public.get_player_rank_facts(37568721, 384, 25533, 'all', false, false, 20);
```

Expected: same six top-20 facts as the old function, execution comfortably below the API timeout,
and `Temp Read Blocks = 0`, `Temp Written Blocks = 0`.

- [ ] **Step 6: Commit**

```powershell
git add supabase/migrations/20260727193000_player_rank_facts_typed_metrics.sql src/modules/player/statistics/__tests__/usePlayerStatHighlights.hook.test.ts
git commit -m "perf: optimize player rank facts"
```

---

### Task 6: Research and database verification gate

**Files:**

- Modify: `src/modules/leagues/research/README.md`
- Modify: `src/modules/player/statistics/README.md`

**Interfaces:**

- Validates every preceding task as one testable subsystem.

- [ ] **Step 1: Update module documentation**

Document season-wide transfer aggregation, current/previous-team display, modal scrolling
hierarchy, exact-season rank scope, and typed metric expansion. Remove statements that claim
duplicate Research rows represent different seasons.

- [ ] **Step 2: Run focused suites**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/research/__tests__ src/modules/player/statistics/__tests__
```

Expected: PASS.

- [ ] **Step 3: Run static verification**

```powershell
npm run typecheck
npm run lint
git diff --check
```

Expected: typecheck PASS, lint with zero errors, diff check PASS.

- [ ] **Step 4: Perform live smoke checks**

Verify:

1. Serie A 2025/26, Inceppato, attacker, min 5, six without goal, average 1 excludes Giovane.
2. Lower threshold includes Giovane with 19 and shows Hellas Verona → Napoli.
3. Last-event and next-match rows show opponent plus date and navigate correctly.
4. Stats → Passing expands and scrolls to the final metric.
5. No `57014` appears for the benchmarked highlight call.

- [ ] **Step 5: Commit documentation**

```powershell
git add src/modules/leagues/research/README.md src/modules/player/statistics/README.md
git commit -m "docs: explain research transfer aggregation"
```
