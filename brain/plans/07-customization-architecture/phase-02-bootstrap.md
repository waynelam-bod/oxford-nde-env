# Phase 02: Own bootstrap work without changing the host contract

Back to [[plans/07-customization-architecture/overview]]

- Status: pending.
- Dependency: Phase 01.

## Goal

- Own bootstrap work without changing the host contract. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Touch `src/bootstrap.ts`, `src/app/app.module.ts` and one bootstrap spec. Share stylesheet in-flight work for the same URL and characterize exactly which module lifetime owns service startup. Preserve retries after stylesheet errors; never cache failure permanently. Keep per-key existing-definition guards and subclass-return behavior. Add teardown wiring only for resources demonstrably owned by this module; no new orchestration service or changes to startup order.

## Data structures

- `StylesheetLoadState`: URL and pending/completed promise; module resource ownership remains scoped to the remote injector.

## Verification

- Static: App typecheck, focused bootstrap unit spec, diff check; no lint target exists. Assert public return types and mapping keys remain compatible.
- Runtime: Use isolated registries/documents for (1) concurrent stylesheet load/error, (2) repeated ngDoBootstrap, (3) preexisting custom element with original injector, (4) remote destroy while shell remains active. Mount actual logo/footer and compare guest screenshot. If host relies on multiple independent module instances, preserve them; share only proven document resources.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
