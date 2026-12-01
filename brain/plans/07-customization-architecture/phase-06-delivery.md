# Phase 06: Reduce unchanged delivery reconciliation work

Back to [[plans/07-customization-architecture/overview]]

- Status: pending.
- Dependency: Phase 05.

## Goal

- Reduce unchanged delivery reconciliation work. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Touch `print-deliver.service.ts`, its spec and optional selector file. Keep the exported `printDeliverUpdates` call shape and native update action. Memoize meaningful record/translation/auth inputs and use explicit owned-service comparisons instead of serializing entire arrays. Reconcile selected, previously marked and newly changed delivery entities; retain a cold-start pass for cached markers and immutable cleanup. Use reference-diff bookkeeping when only dictionary identity is available; do not assume host change-ID actions exist.

## Data structures

- `DeliveryReconciliationState`: previous dictionary/entry references, marked record IDs and selected eligibility signature; host delivery payload shape unchanged.

## Verification

- Static: App typecheck and focused existing six delivery cases plus scaling assertions (extend existing scenarios rather than duplicating implementation). No unrelated package changes.
- Runtime: Prove (1) unrelated Search/user changes do no delivery dispatch, (2) JWT/logout/record switch removes all cached custom links, (3) late service/config reload and host entity replacement reconcile, (4) duplicate cleanup converges after own dispatch. Run real ELD E2E. Compare 1/100/1000 cache trials, report any remaining O(N) dictionary walk, and retain full parity over microbenchmark gains.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
