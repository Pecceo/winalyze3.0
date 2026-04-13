# BUNDLE-44 ESLint And Type Hardening Tail

## Findings

- `.eslintrc.cjs` still carries a temporary TODO for restoring stricter lint behavior after the refactor phase
- the repo is green today, but part of that health still depends on relaxed global rules plus targeted overrides instead of a uniformly hardened baseline
- production `app/**` and `src/**` files still contain `19` `eslint-disable` directives, `18` `any` usages, and `21` inline `style={{ ... }}` sites
- `src/core/queryClient.ts` still relies on `queryClient as unknown as any` to bridge the persistence layer

## Goal

Close the remaining lint/type escape hatches so the repo stays green because the code is clean, not because temporary exceptions or compatibility casts still shield the last debt pockets.

## Allowed files

- `.eslintrc.cjs`
- `src/core/queryClient.ts`
- any `app/**/*` or `src/**/*` file that still contains the remaining production `eslint-disable`, `any`, or inline-style debt
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- lowering lint/type strictness to keep the repo green
- blanket-disable directives to paper over warnings
- broad feature refactors unrelated to the cited debt
- changing test expectations unless required by the touched type/lint cleanup

## Expected outcomes

1. Temporary lint-config TODO debt is either removed or reduced to narrowly justified exceptions.
2. The remaining production `eslint-disable` directives and `any` usages in scope are eliminated or replaced with tighter, documented patterns.
3. The remaining production inline-style hotspots in scope are extracted into rule-compliant styling.
4. `src/core/queryClient.ts` no longer depends on `as unknown as any`.
5. Repo-wide lint and typecheck remain green after the hardening.

## Non-goals

- redesigning stable UI behavior
- touching docs-only/test-only `eslint-disable` debt unless it blocks the scoped cleanup
- broad TypeScript strict-mode policy changes

## Validation

- run `npm run lint`
- run `npm run typecheck -- --pretty false`
- inspect the touched files for any remaining production `eslint-disable`, `any`, or inline-style escape hatches inside bundle scope

## Completion rule

This bundle is complete only when the cited production lint/type escape hatches in scope are removed without sacrificing the green repo-wide lint/typecheck gates.
