---
name: route-contracts
description: Repair WinAlyze non-auth route-entry contracts for route/tab registration, feature gates, direct access, thin wrappers, resolvers, missing params, redirects, placeholders, and recovery. Excludes Auth callbacks, Auth redirects, and legal/consent boundaries.
---

# Route Contracts

Govern only the contract from a navigation or deep-link entry point to a valid screen state.

## In scope

- route or tab registration and discoverability
- feature-gated registration plus direct-access behavior
- thin routes and wrappers that pass or resolve required identity
- shared resolvers at the route boundary
- missing, malformed, or stale route parameters
- exposed placeholders and unavailable destinations
- redirects, fallbacks, and non-auth deep-link recovery states

Inspect the current route tree under `app/`, the directly owned wrapper or resolver, current feature-flag sources, and focused route tests before changing behavior. Do not infer reachability from filenames alone.

## Workflow

1. Trace each affected entry path: registration or link source, route file, params, gate, wrapper/resolver, destination, and fallback.
2. State one explicit contract for navigation and direct access. A hidden tab may still need a safe direct-access boundary; a visible route must not land on an inert placeholder.
3. Apply a feature gate at the registration surface and, when direct access remains possible, at the runtime boundary. Preserve a deterministic disabled-state outcome.
4. Keep route files thin. Pass valid params to the owned screen or use a shared resolver when stable identity must be derived. Do not duplicate product queries in wrappers.
5. Handle missing or invalid params explicitly with a bounded redirect, unavailable state, or recovery action. Prevent redirect loops and preserve the canonical destination.
6. Remove a wrapper only when it adds no routing, resolving, gating, or recovery behavior and its consumers are verified.

## Boundaries

- OAuth, PKCE, password recovery, logout, and any callback carrying auth state belong to `$auth-security-compliance`.
- Internal product behavior after a valid screen is reached, generic visual redesign, and unrelated data fetching are out of scope.
- Data loading is in scope only when needed to resolve route identity or prove the entry contract; domain assembly remains with the owning module.
- Broad navigation-architecture rewrites require explicit scope.

## Validation and stops

Test both registered navigation and direct access where applicable, including enabled/disabled gates, valid/missing params, redirect destination, and recovery actions. Use focused route or wrapper tests plus scoped lint/typecheck.

Stop if the canonical destination or product decision is unclear, required identity cannot be resolved safely, the change would cross into an auth callback, or fixing the route requires building an unspecified product feature. Do not deploy, publish links, or change hosted association files without explicit authorization.
