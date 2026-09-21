# Match Overview Editorial Design

## Status

Approved through collaborative design on 2026-07-28. Revised after editorial review on the same
date to replace rigid quantity and length rules with an adaptive narrative contract.

## Objective

Add `Panoramica` as the first tab of every upcoming match. It gives the user a short, human,
editorial introduction to the two teams and their interaction before the user studies the evidence
in the existing pre-match tabs.

The feature is not a prediction generator. WinAlyze owns the data, thresholds, findings, priorities,
and editorial constraints. A language model acts only as a multilingual writer over an approved,
language-neutral narrative plan.

## Product Contract

The pre-match tab order becomes:

1. `Panoramica`
2. `Confronta`
3. `Analisi`
4. `Testa a testa`
5. `Formazioni`
6. `Duelli`

`Panoramica` is the initial pre-match screen. It is available for every future fixture that can be
opened in the app and for all six supported locales:

- Italian (`it`)
- English (`en`)
- Spanish (`es`)
- French (`fr`)
- German (`de`)
- Portuguese (`pt`)

A fixture is eligible when the app can route to it, it is not final, it has a valid future kickoff,
and both participating teams are known. Evidence sufficiency does not determine eligibility; it
determines whether the user sees a generated article, the deterministic fallback, or the controlled
limited-evidence state.

The same fixture, locale, and published data snapshot always return the same article to every user.
Opening the tab never invokes a model and there is no user-facing regenerate action.

The target is a compact introductory read whose length follows the available evidence:

- limited evidence: approximately 80–120 words;
- normal evidence: approximately 130–180 words;
- rich evidence: approximately 180–230 words.

These are writing targets rather than minimum publication thresholds. The only rigid total limit is
250 words. The validator rejects empty or generic sections, but never requires padding to reach a
minimum.

The rendered article contains no:

- exact statistical quantities;
- unsupported quantitative claims;
- digits outside exact authorized entity names;
- percentages;
- odds;
- exact scores;
- tables, charts, gauges, or statistical cards;
- betting recommendations;
- deterministic language that presents an uncertain outcome as certain.

The article may use qualitative comparisons, frequencies, magnitudes, continuity, and directions
only when the deterministic editorial engine has already classified and admitted them. Expressions
equivalent to “with continuity”, “more rarely”, or “in clear improvement” are valid when their
semantic strength comes from the engine. The language model may realize an authorized band
naturally, but may not promote, weaken, or invent it.

## Editorial Voice

The voice is journalistic, sober, competent, and readable by a non-specialist. It introduces the
match without behaving like a tipster.

The writer must:

- vary sentence construction and rhythm;
- use team names naturally;
- connect facts only when the narrative plan explicitly permits the connection;
- preserve meaningful contradictions;
- foreground the selected editorial angle rather than enumerate findings;
- express an admitted critical tension or conditional scenario when available;
- communicate limited evidence without sounding defensive;
- leave analysis and proof to the other tabs.

The writer must avoid:

- hype and promotional language;
- formulaic openings such as the equivalent of “an interesting match awaits”;
- repeated use of “the team arrives”;
- invented causes for statistical changes;
- empty football clichés;
- padding when the narrative plan has few admitted findings.

Interpretation is not treated as prediction. The article may explain why two supported profiles
create a tension and may state a conditional match scenario. It may not turn that scenario into a
probability, a predicted winner, or an inevitable outcome.

A versioned multilingual style guide contains positive and negative examples for every supported
locale. Prompt changes are evaluated against a fixed editorial corpus before publication.

## Information Architecture

The approved macro-format is `Due squadre, poi la sfida`. It fixes the semantic progression, not a
sentence template or a mandatory paragraph count. The selected angle, evidence tier, and narrative
shape determine the amount of space given to each block.

### Opening

A small eyebrow such as `La partita in breve`, followed by:

- a generated editorial headline;
- a short lead framing the different or similar moments of the two teams.

### Home team

`Come arriva <home team>` explains the most relevant admitted facts about:

- recent form;
- home-role performance;
- attacking and defensive condition;
- distinctive statistical identity;
- material absences;
- contradictions or limitations.

### Away team

`Come arriva <away team>` follows the same principles but evaluates the club in its upcoming away
role.

### Matchup

`Quando i due profili si incontrano` explains the admitted interactions between the two profiles.
It may describe tensions such as control against transition, attacking pressure against defensive
fragility, or discipline against a contact-heavy opponent. When the engine admits a conditional
scenario, this section may explain what could become important if its supported trigger occurs. It
does not state a predicted result.

### Contextual continuation

Each substantive block may expose a contextual link to the tab containing its evidence:

- `Confronta`
- `Analisi`
- `Testa a testa`
- `Formazioni`
- `Duelli`

Links are attached to the paragraph they support rather than collected into a generic button group.

The final metadata line says, in localized prose, that the overview uses the most recent available
data. It does not display a timestamp.

A discreet disclosure states that the overview was produced automatically from WinAlyze data.

## Data Scope

The first version may use the following validated sources already represented in the application or
the current pre-match work:

- fixture, league, season, kickoff, and home/away orientation;
- standings and competition form;
- completed fixtures and match statistics;
- season-level general, home, and away team aggregates;
- recent general, home, and away aggregates;
- league averages;
- sidelined players and roster-importance data;
- probable or official lineup state when available;
- admitted findings from the head-to-head engine.

The context contract can also accept verified human-context events. An event must be structured and
contain its type, affected team, approved source identifier, confirmation time, freshness or expiry
time, and verification state. Initially the engine may use only events already supplied by trusted
structured sources. Examples include confirmed absences or returns, probable or official lineup
changes, deterministically derived fixture congestion, and an official coaching change when a
trusted source provides it.

The engine may derive these editorial topic families:

- recent form;
- trend against the team's season baseline;
- home or away role performance;
- attacking production and condition;
- defensive solidity or fragility;
- distinctive style relative to league context;
- discipline and relevant game-state tendencies;
- material availability;
- admitted head-to-head context;
- contradictions between recent and longer-term signals.

The first version excludes:

- bookmaker odds;
- betting value or recommendations;
- model outcome probabilities;
- unsupported expected-goals claims;
- external news or rumours;
- unverified coaching or corporate narratives;
- inferred player form that is not supported by the available player data;
- any causal explanation not present in an approved source.

Missing data remains missing. It must never be normalized to a factual zero.

## Architecture Boundaries

The feature has seven bounded units.

### Match overview context

A server-side read model gathers and validates the source data required for one fixture. The mobile
application does not assemble the generation context.

The read model returns typed source records and explicit missing-data markers. It performs no prose
generation and no editorial prioritization.

### Editorial engine

A pure deterministic module converts the validated context into admitted findings. It performs no
network I/O, imports no React code, and does not call the language model.

Each finding contains:

```ts
type EditorialFinding = {
  id: string;
  scope: 'home' | 'away' | 'matchup';
  topic: 'form' | 'attack' | 'defence' | 'style' | 'discipline' | 'availability' | 'head_to_head';
  direction: 'positive' | 'negative' | 'neutral' | 'mixed';
  magnitude: 'subtle' | 'meaningful' | 'strong';
  continuity: 'isolated' | 'intermittent' | 'recurring' | 'sustained';
  horizon: 'recent' | 'role' | 'season' | 'cross_horizon';
  confidence: 'limited' | 'normal' | 'high';
  priority: number;
  evidenceIds: string[];
  targetTab: 'compare' | 'analysis' | 'headtohead' | 'officials' | 'duels';
  freshnessKey: string;
};
```

The precise numeric evidence stays server-side. The writer-facing representation contains semantic
classifications only.

Verified human context enters the engine through a separate bounded type:

```ts
type VerifiedContextEvent = {
  id: string;
  teamId: string;
  kind: 'absence' | 'return' | 'lineup' | 'fixture_congestion' | 'coach_change';
  sourceId: string;
  confirmedAt: string;
  expiresAt: string;
  verification: 'confirmed';
  evidenceIds: string[];
};
```

Adding a new event kind or source requires a context and policy change. The model never browses for,
selects, or verifies human-context events.

### Editorial director

The director removes duplication and assembles a deterministic `NarrativePlan`. It chooses:

- one supported editorial angle;
- a narrative shape that preserves the home, away, then matchup progression;
- a limited set of home and away findings;
- meaningful contradictions rather than flattening them;
- one matchup tension and, when supported, one conditional scenario;
- the qualitative bands the writer may express;
- an adaptive content tier and target budget;
- evidence-backed contextual destinations;
- explicit prohibited concepts.

The initial angle registry includes divergence, convergence, recent reversal, home-away tension,
opposed identities, shared fragility, availability disruption, and genuine uncertainty. Each angle
has explicit eligibility conditions. Eligible angles are ranked by salience and confidence; close
scores use a stable fixture-based tie-break. The same context and versions therefore produce the
same plan, while different fixtures can legitimately receive different editorial constructions.

A conditional scenario contains a supported trigger, the opposing pressure or response, confidence,
and evidence identifiers. It never contains a predicted outcome. The director does not force every
topic family, section length, or scenario to appear.

The plan contract is equivalent to:

```ts
type NarrativePlan = {
  id: string;
  angle: {
    kind:
      | 'divergence'
      | 'convergence'
      | 'recent_reversal'
      | 'home_away_tension'
      | 'opposed_identities'
      | 'shared_fragility'
      | 'availability_disruption'
      | 'genuine_uncertainty';
    findingIds: string[];
  };
  shape: 'contrast' | 'parallel' | 'progressive' | 'contradiction';
  contentTier: 'limited' | 'normal' | 'rich';
  preferredWordRange: { min: number; max: number };
  hardMaximumWords: 250;
  openingFindingIds: string[];
  homeFindingIds: string[];
  awayFindingIds: string[];
  matchupFindingIds: string[];
  scenario: {
    id: string;
    triggerClaimId: string;
    responseClaimId: string;
    confidence: 'limited' | 'normal' | 'high';
    evidenceIds: string[];
  } | null;
  authorizedQualitativeBands: string[];
  prohibitedConcepts: string[];
};
```

The preferred range guides generation but is not a publication minimum. Falling below it is valid
when every included section is substantive; exceeding the plan's preferred maximum is valid only
within the rigid 250-word ceiling and when all content maps to admitted claims.

### Editorial policy

The policy controls admission thresholds, qualitative wording bands, angle eligibility, priority,
section eligibility, scenario construction, unsupported inferences, and prohibited topics. It is
versioned independently from the prompt.

New knowledge requires a context or engine change. A change in what to emphasize requires a policy
change. Tone and phrasing changes belong to the prompt and style guide. Structural changes belong to
the output schema and UI.

### Language-model writer

The OpenRouter adapter receives:

- the language-neutral `NarrativePlan`;
- the versioned editorial policy;
- the multilingual style guide;
- the strict output schema.

It receives no user identifiers, device information, authentication data, or raw user input.

One primary request produces all six locales. Each locale uses the same plan, angle, qualitative
bands, and scenario but may vary phrasing, rhythm, and idiom naturally. Semantic meaning may not
vary by locale.

The configured model is a specifically evaluated free-model slug, not the random free router. The
slug is runtime backend configuration because free-model availability can change. Replacing it
requires the editorial evaluation gate described below.

All configured primary and fallback slugs must be free variants. There is no automatic paid
fallback.

### Validator and publisher

The validator treats model output as untrusted. It validates structure, content rules, evidence
references, locale completeness, and editorial lint before publication.

The publisher makes a complete six-locale generation visible atomically. Invalid drafts never
replace a valid published generation.

### Mobile read surface

The Expo module reads only the latest published localization for the selected fixture and app
locale. It renders validated fields and contextual navigation. It has no OpenRouter dependency and
no generation secret.

The proposed module is:

```text
src/modules/match/upcoming/overview/
  __tests__/
  components/
  hooks/
  i18n/
  screens/
  services/
  types/
  index.ts
```

The thin tab route is `app/match/[id]/(tabs)/overview.tsx`. The public label remains `Panoramica`.

## Generation Flow

The flow is:

```text
validated sources
  -> match overview context
  -> editorial engine
  -> editorial director and policy
  -> narrative-plan fingerprint gate
  -> durable generation queue
  -> OpenRouter free writer
  -> validator
  -> atomic publisher
  -> mobile read surface
```

### Scheduling

The initial article is queued when a future fixture first becomes eligible for generation.

Every future fixture is checked daily. A routine daily generation is allowed at most once in a
rolling 24-hour period. If normalized source data, narrative-plan content, or any relevant version is
unchanged, the model call is skipped.

The final match-day behavior is:

- if the last valid generation is stale or material input has changed, queue a final snapshot at
  30 minutes before kickoff;
- this final conditional snapshot may be additional to the routine daily refresh;
- no generation starts after the 30-minute cutoff;
- failure of the final snapshot leaves the previous valid article published.

Queue priority is earliest kickoff first. A daily internal call budget remains below OpenRouter's
account limit. When demand exceeds that internal budget, later fixtures wait while their previous
valid article remains available.

### Infrastructure

The first version uses Supabase rather than adding n8n to the critical path:

- Supabase Cron periodically identifies due work;
- a private durable Supabase Queue holds idempotent fixture jobs;
- a secret-authenticated Edge Function consumes a small batch per invocation;
- the Edge Function builds the narrative plan, calls OpenRouter when required, validates, and
  publishes;
- the app reads published content through an RLS-protected table or security-invoker read model.

The queue is not exposed to mobile Data API consumers.

### Idempotency and fingerprinting

The generation identity includes at least:

- fixture identifier;
- normalized narrative-plan hash;
- source-data freshness hash;
- editorial-policy version;
- prompt and style-guide version;
- output-schema version;
- locale-set version;
- configured model slug.

Repeated jobs with the same identity do not call OpenRouter again.

## Persistence Model

The persistence model has two public-domain tables and one private processing surface:

- `match_overview_generations`
- `match_overview_localizations`
- private PGMQ queue `match_overview_generation`

### `match_overview_generations`

One generation record stores:

- fixture identifier;
- narrative-plan and source hashes;
- selected angle, content tier, and optional scenario identifier;
- data snapshot time;
- all policy, prompt, schema, locale-set, and model versions;
- generation status;
- attempt count;
- model metadata and token usage;
- creation, validation, and publication times.

### `match_overview_localizations`

One localization per generation and locale stores:

- headline;
- lead;
- home heading and body;
- away heading and body;
- matchup heading and body;
- contextual target for each eligible block;
- hidden evidence identifiers;
- localized freshness and disclosure labels;
- validation status.

### Private processing

Queue messages, invalid drafts, and operational diagnostics remain private. Published generations
and localizations are read-only to app clients. Draft, invalid, and superseded content is not
returned by the public read contract.

RLS is enabled on every exposed table. The mobile role has no insert, update, or delete permission.
Privileged worker operations remain server-side. The app reads through
`get_match_overview(p_fixture_id, p_locale)`, a security-invoker read contract that returns only the
latest fully published localization. Both `anon` and `authenticated` may execute that read contract;
neither role may inspect drafts, generation diagnostics, or queue messages.

## Output Contract

The model returns strict structured output equivalent to:

```ts
type LocalizedOverview = {
  locale: 'it' | 'en' | 'es' | 'fr' | 'de' | 'pt';
  headline: string;
  lead: string;
  openingClaimIds: string[];
  openingEvidenceIds: string[];
  home: {
    heading: string;
    body: string;
    claimIds: string[];
    evidenceIds: string[];
    targetTab?: 'compare' | 'analysis' | 'headtohead' | 'officials' | 'duels';
  } | null;
  away: {
    heading: string;
    body: string;
    claimIds: string[];
    evidenceIds: string[];
    targetTab?: 'compare' | 'analysis' | 'headtohead' | 'officials' | 'duels';
  } | null;
  matchup: {
    heading: string;
    body: string;
    claimIds: string[];
    evidenceIds: string[];
    targetTab?: 'compare' | 'analysis' | 'headtohead' | 'officials' | 'duels';
  } | null;
};

type MatchOverviewWriterOutput = {
  schemaVersion: string;
  narrativePlanId: string;
  localizations: LocalizedOverview[];
};
```

Static UI labels, the freshness line, and the disclosure may remain application i18n rather than
model output when they do not require generated grammar.

The validator requires:

- exactly one entry for every supported locale;
- no unexpected fields;
- the exact narrative-plan identifier supplied to the writer;
- valid and authorized claim identifiers;
- valid and authorized evidence identifiers;
- only allowed team and player entities;
- content below the rigid total maximum, with any preferred-range variance backed by substantive
  admitted claims rather than padding;
- no digits or exact statistical quantities outside authorized entity names;
- no percentages, odds, exact scores, prohibited topics, or tipster phrasing;
- no stronger or weaker qualitative band than the plan authorizes;
- no invented causal connection, prediction, or unsupported conditional scenario;
- no empty generic section;
- plausible language for the declared locale and no identical output reused across locales;
- the same angle, scenario, required claims, and semantic topics represented across locales.

Evidence attachment is a traceability contract, not independent proof that arbitrary prose is
entailed. Hallucination risk is constrained primarily by giving the writer a closed narrative plan,
then reinforced through claim, qualitative-band, entity, topic, evidence, prohibited-language,
corpus, and human-review gates.

The six locales are published only after the complete set passes. A failed locale may receive a
targeted repair request using the same narrative plan. The repaired complete set is then revalidated
and published atomically.

## Error Contract

The runtime behavior is:

```text
valid complete generation
  -> publish atomically

invalid generation
  -> limited targeted retry

retry exhausted
  -> keep the last valid published generation

no prior valid generation
  -> render the deterministic localized fallback

insufficient evidence for even the fallback
  -> render an honest controlled editorial state
```

Retries use bounded exponential backoff and respect OpenRouter retry guidance. Rate limits, provider
outages, schema failures, and validation failures never surface as raw errors in the app.

The deterministic fallback uses the same narrative plan and app-owned localization templates. It is
intentionally less varied but preserves the selected angle, authorized qualitative bands, and any
scenario that can be expressed safely.

## OpenRouter Cost and Safety Contract

As documented on 2026-07-28, OpenRouter raises the free-model account limit to 1,000 requests per
day after the account has purchased at least USD 10 of credits. `:free` model calls are documented
as zero-price inference. OpenRouter also reserves the right to expire unused credits after one year
and may change commercial terms. The request limit is account-wide, and repair or retry calls count
against it.

The implementation therefore relies on technical controls, not on an assumption that terms never
change:

- a dedicated backend-only API key;
- auto-recharge disabled;
- a model allowlist containing free slugs only;
- no fallback to a paid slug;
- an API-key spending limit or guardrail;
- an internal daily request budget below the provider limit;
- live usage and balance monitoring;
- fail-closed behavior when no approved free model is available.

The initial credit purchase may incur OpenRouter's separate purchase fee. The application does not
consume that balance when it invokes only documented free variants, but the balance is monitored for
unexpected movement.

References:

- [OpenRouter free-model limits and billing FAQ](https://openrouter.ai/docs/faq)
- [OpenRouter free variants](https://openrouter.ai/docs/guides/routing/model-variants/free)
- [OpenRouter guardrails](https://openrouter.ai/docs/guides/features/guardrails/overview)
- [OpenRouter terms](https://openrouter.ai/terms)

## Security and Privacy

The OpenRouter key is stored only in Supabase Edge Function secrets. It never appears in Expo
environment variables, the application bundle, database rows readable by mobile clients, logs, or
analytics.

The model request contains football-domain data only. It contains no profile, user, device, session,
or behavioral data.

The worker is backend-authenticated. The public app cannot enqueue arbitrary prompts or invoke the
writer. The queue remains private and the public read model exposes published content only.

No secret value is logged. Operational logs use fixture identifiers, content hashes, versions,
status codes, and safe provider metadata.

## Testing

### Pure engine tests

Unit tests cover:

- positive, negative, stable, and mixed form;
- general versus home/away role differences;
- league-baseline admission;
- qualitative magnitude, continuity, and horizon bands;
- insufficient samples;
- missing and partial data;
- relevant availability;
- verified human-context admission, freshness, and expiry;
- duplicate suppression;
- angle eligibility, ranking, and stable tie-breaking;
- content-tier and target-budget selection;
- contradictions;
- conditional-scenario construction and rejection;
- contextual target selection;
- deterministic narrative-plan hashing.

### Editorial corpus

A fixed corpus covers:

- both teams in good form;
- both teams struggling;
- an apparent favorite with contradictory evidence;
- a first matchday;
- league and cup fixtures;
- limited evidence;
- material absences;
- verified return, congestion, and official coaching-change events;
- no head-to-head history;
- very similar profiles;
- strongly opposed profiles;
- recent reversal;
- genuine uncertainty with no admissible scenario.

Every engine, policy, prompt, style-guide, schema, or model change runs against this corpus in all
six locales.

### Automated editorial checks

Tests assert:

- strict schema compliance;
- all locales present;
- no visible digits or exact statistical claims outside authorized entity names;
- authorized qualitative bands are preserved without promotion or weakening;
- valid evidence coverage;
- valid claim, angle, and scenario coverage;
- no unauthorized entities or topics;
- adaptive target-budget and rigid maximum compliance;
- no banned clichés;
- acceptable lexical and structural variation across different fixtures;
- semantic consistency across locales;
- deterministic fallback behavior.

Naturalness cannot be proven by schema validation. Release evaluation therefore includes human
review of corpus samples for fidelity, naturalness, usefulness, critical tension, restraint, and
distinctiveness. Approved examples remain regression fixtures. Similarity checks flag recurring
openings, transitions, conclusions, and narrative shapes; they do not manufacture variety by merely
swapping synonyms.

### Integration tests

Integration coverage includes:

- context read model validation;
- duplicate queue delivery and idempotency;
- unchanged-fingerprint skip;
- normal daily and final cutoff scheduling;
- mocked OpenRouter success, rate limit, outage, partial locale, invalid JSON, and invalid claims;
- targeted locale repair;
- atomic publication;
- previous-version preservation;
- public RLS read access and denied mutation;
- absent-secret fail-closed behavior.

## Observability

Each generation records:

- fixture and fingerprint;
- all content and model versions;
- selected free model;
- selected angle, content tier, and scenario presence;
- per-locale validation outcome;
- attempt count;
- token usage and latency;
- rejection category;
- queue and publication timestamps;
- daily request-budget state.

Invalid raw drafts remain private and have bounded diagnostic retention if retained at all.

Product analytics measure:

- overview availability;
- fallback usage;
- freshness at open and kickoff;
- contextual navigation from overview into evidence tabs;
- unavailable or rejected generation rates by model and locale;
- angle distribution and corpus-similarity alerts.

The primary product signal is whether the overview helps users continue into the relevant evidence
tabs, not whether it artificially maximizes reading time.

## Release Gates

The feature ships behind a pre-match overview feature flag.

Rollout proceeds as:

1. shadow generation without app visibility;
2. corpus and real-fixture review in all locales;
3. internal feature-flag release;
4. monitored gradual production release;
5. wider enablement only after quota, fallback, freshness, and content-quality metrics are healthy.

A new free model enters the allowlist only after passing the editorial corpus. If the active model
disappears before another model passes, generation fails closed and the deterministic fallback
remains active.

## Success Criteria

The design succeeds when:

- every eligible upcoming fixture has a readable overview or honest controlled fallback;
- no published generated article contains digits or exact statistical quantities outside authorized
  entity names;
- every published paragraph maps to admitted claims and evidence;
- qualitative strength always comes from the deterministic engine;
- all six locales communicate the same angle, scenario, and findings;
- article length follows evidence richness without padding;
- corpus review shows meaningful variation rooted in match context rather than random wording;
- opening the tab never waits for model inference;
- provider failure never removes a valid existing article;
- no application call can consume a paid model accidentally;
- the overview drives relevant exploration of the evidence tabs;
- changes to data logic, editorial policy, prompt, schema, and model remain independently versioned
  and testable.

## Out of Scope

The first version does not include:

- user-personalized articles;
- user prompts or conversational follow-ups;
- manual regeneration;
- live in-match rewriting;
- post-match summaries;
- external news ingestion;
- rumours and unverified coaching or corporate narratives;
- betting recommendations;
- model-generated data analysis;
- automatic paid-model fallback;
- autonomous silent switching between untested free models.

## Approved Decisions

- `Panoramica` is the first pre-match tab.
- The format is `Due squadre, poi la sfida`.
- The UI contains no exact statistical quantities; authorized qualitative intensity and frequency
  remain valid prose.
- Length is adaptive to evidence richness, has no rigid minimum, and has a 250-word hard maximum.
- The tone is sober, journalistic, and non-promotional.
- WinAlyze owns all analysis and editorial decisions.
- The language model is a constrained multilingual writer only.
- A deterministic editorial director chooses the angle, narrative shape, qualitative bands, tension,
  and optional conditional scenario.
- Evidence-backed interpretation and conditional scenarios are allowed; outcome predictions are not.
- Human context is allowed only when structured, verified, fresh, and supplied by an approved source.
- All six supported locales ship together.
- Every future fixture is covered.
- There is one routine daily refresh, skipped when unchanged.
- A final conditional snapshot may run 30 minutes before kickoff.
- Generation stops after the cutoff.
- One primary request generates all locales.
- Publication is atomic across locales.
- The first implementation uses Supabase Cron, Queue, Edge Functions, and persistence.
- OpenRouter is accessed through a free-only, fail-closed backend configuration.
- The deterministic writer remains the universal fallback.
