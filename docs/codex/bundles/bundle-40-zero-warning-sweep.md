# BUNDLE-40 Zero Warning Sweep

## Findings

- the current lint baseline still reports a large warning backlog after the hard errors are addressed
- the biggest warning buckets are unused styles, color literals, inline styles, unused variables, and stale disable directives
- current hotspot files include `ClassicAnalysisView.tsx`, `UnavailablePlayers.tsx`, `SearchBar.tsx`, auth/legal surfaces, route layouts, `HomeTabBar.tsx`, `MarketFamilyPickerModal.tsx`, and `predictions/services/engine.ts`

## Goal

Drive the repo from a warning-heavy lint baseline to `0 errors / 0 warnings` without disabling rules or hiding debt behind blanket exceptions.

## Allowed files

- any `app/**/*` or `src/**/*` file that is still reported by `npm run lint`
- priority hotspots from the measured warning baseline, including:
- `src/modules/match/upcoming/analysis/**/*`
- `src/modules/team/**/*` files still reported by lint
- `src/modules/homepage/**/*` files still reported by lint
- `src/modules/auth/**/*` files still reported by lint
- `src/modules/leagues/predictions/**/*` files still reported by lint
- route layout files still reported by lint
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- disabling lint rules to make the bundle pass
- behavior-changing refactors that are unrelated to the lint findings
- introducing new design/system abstractions unless the warning cannot be removed safely otherwise
- reintroducing warnings in previously clean files

## Expected outcomes

1. `npm run lint` reports `0` errors and `0` warnings.
2. Dead styles, inline styles, color literals, unused variables, and stale disable directives are removed or replaced with rule-compliant code.
3. Import-order/default-export debt still visible after earlier bundles is closed.
4. Touched files remain behaviorally equivalent aside from lint-safe refactors.

## Non-goals

- feature redesign
- new product functionality
- reducing typecheck/test scope
- changing lint configuration severity to hide debt

## Validation

- run `npm run lint`
- confirm the output is completely green with no warnings left
- spot-check touched screens/components for obvious runtime regressions where the lint cleanup required structural edits

## Completion rule

This bundle is complete only when the real repo-wide lint command exits green with `0 errors / 0 warnings` and no rule was silenced to get there.
