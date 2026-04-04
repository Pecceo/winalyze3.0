# BUNDLE-09 Price Release Gating

## Findings

- AUD-0032

## Goal

Resolve the release-facing pricing CTA gap safely by removing or disabling misleading subscription entry points until a real checkout flow exists.

## Allowed files

- `app/homepage/(tabs)/price.tsx`
- `app/homepage/(tabs)/_layout.tsx` only if required for tab gating
- `src/modules/homepage/price/screens/PriceScreen.tsx`
- `src/modules/homepage/price/components/PlanCard.tsx`
- `src/modules/homepage/price/hooks/usePlans.ts`
- `src/modules/homepage/price/services/queries.ts`
- `src/modules/homepage/shared/constants/tabs.ts` only if required for safe tab visibility
- targeted tests for affected pricing files if present or clearly needed
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- billing backend
- supabase migrations
- native IAP integration
- auth/legal/account lifecycle code
- leagues/match/player/team modules
- CI workflows
- broad homepage navigation redesign
- fake checkout mock flows presented as production-ready

## Expected outcomes

1. The app no longer exposes a misleading live subscription CTA without a real checkout.
2. The pricing surface is handled in one release-safe way:
   - CTA visibly disabled with explicit “not available yet” behavior, or
   - price module/tab hidden from primary navigation, or
   - both, if needed for consistency.
3. No release-facing path suggests a purchase flow that does not actually exist.
4. Existing tracking does not fire a fake checkout-navigation success for a non-existent flow.
5. The remediation remains minimal and localized to pricing/homepage surfaces.

## Non-goals

- implementing real checkout
- adding fake or placeholder payment flows
- redesigning pricing catalog logic
- solving monetization architecture
- broad tab-system refactors

## Validation

- verify no visible release-facing CTA initiates a fake checkout path
- verify disabled/hidden pricing behavior is explicit and consistent
- verify any tracking tied to fake checkout is removed or corrected
- run the smallest targeted lint/tests/typecheck possible on touched pricing files
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when the release candidate no longer exposes a misleading non-functional subscription CTA or path.
