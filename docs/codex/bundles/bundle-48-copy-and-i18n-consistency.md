# BUNDLE-48 Copy And I18n Consistency

## Findings

- `app/_layout.tsx` and `src/core/auth/errors.ts` still expose user-facing hardcoded English copy
- other runtime modules still expose hardcoded Italian strings alongside existing `t(...)` and register-based i18n infrastructure
- the current locale strategy exists, but bootstrap/auth/shared copy is not yet consistently routed through it

## Goal

Normalize user-facing copy onto one locale-aware strategy so bootstrap/auth/shared states stop mixing hardcoded English and Italian with partial i18n usage.

## Allowed files

- `app/_layout.tsx`
- `src/core/auth/errors.ts`
- `src/core/i18n/**/*`
- `src/modules/**/i18n/**/*`
- the specific runtime screens/components that still contain user-facing hardcoded copy in the touched scope
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- broad marketing copy rewrites unrelated to consistency
- locale expansion beyond what the current app infrastructure supports
- changing business logic under the cover of text cleanup

## Expected outcomes

1. The touched bootstrap/auth/shared copy paths use the repo’s i18n strategy instead of hardcoded mixed-language strings.
2. Hardcoded English/Italian hotspots in scope are removed or intentionally centralized.
3. The touched modules follow one clear pattern for locale-aware copy registration and consumption.
4. Existing screens keep the same functional behavior while their copy surface becomes consistent.

## Non-goals

- translating the entire repository in one pass
- redesigning content tone beyond consistency requirements
- touching tests/docs outside what is needed to keep the touched copy paths aligned

## Validation

- run `npm run lint`
- run `npm run typecheck -- --pretty false`
- run focused tests for the touched screens/components where they already exist
- inspect the touched scope for remaining user-facing hardcoded mixed-language strings

## Completion rule

This bundle is complete only when the touched user-facing copy surface follows one consistent locale-aware strategy and the cited mixed-language hotspots are gone.
