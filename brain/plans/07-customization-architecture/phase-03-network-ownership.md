# Phase 03: Give global interception one installation owner

Back to [[plans/07-customization-architecture/overview]]

- Status: pending.
- Dependency: Phase 02; use primo-response-rewriting guidance.

## Goal

- Give global interception one installation owner. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Touch `network-interceptor.service.ts`, a narrow `network-interceptor-ownership.ts` helper if necessary, and its spec. Change installation/release ownership as one concern: one wrapper layer across remote instances with owner leases; retain instance `init()` and early constructor call. Restore globals on final release only when still pointing to our wrapper. Preserve later wrappers and fail-open behavior; do not change transform rules.

## Data structures

- `NetworkPatchLease`: original globals, installed wrapper identities, active owner count and translation-configuration ownership. Characterize current multi-view translation updates and preserve their effective rule precedence; do not freeze configuration to the first owner or introduce new refresh semantics.

## Verification

- Static: App typecheck and focused ownership specs; check no exported integration method disappears. Keep proxy twin unchanged because rule semantics are unchanged.
- Runtime: In an isolated window test (1) repeated init/two injectors, (2) release order and re-init, (3) later third-party wrapper, (4) nonmatching fetch/XHR transparency. Exercise host request after early bootstrap with raw response fixtures. Match baseline layer count=1 and zero active owned layers after final release where restoration is possible.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
