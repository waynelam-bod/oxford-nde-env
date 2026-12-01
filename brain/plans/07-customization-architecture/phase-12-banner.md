# Phase 12: Own banner callbacks and scope selection

Back to [[plans/07-customization-architecture/overview]]

- Status: pending.
- Dependency: Phase 11; phase-01 scope-state evidence.

## Goal

- Own banner callbacks and scope selection. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Touch `home-banner.service.ts` and its new spec; optional narrow selector helper is third file. Keep public methods, random/default/library selection, eager preload policy and crossfade. Cancel pending translations/crossfade/retry on destroy or host replacement. Prefer verified host scope selector over document click capture; if unavailable retain the exact click behavior scoped to its menu/root, with explicit release. Keep bounded discovery outside Angular.

## Data structures

- `BannerWorkState`: active host generation, pending handles and selected library; current `HomeBannerConfig` remains accepted.

## Verification

- Static: App typecheck and focused fake-timer banner tests. Preserve asset URL resolution; no image policy or fade duration changes.
- Runtime: Prove (1) delayed/missing/replaced host, (2) library and nonlibrary scope transitions, (3) rapid selections then destroy during translation/fade, (4) random fallback/preload deduplication parity. Compare 150ms fade and desktop/mobile visuals; verify retry bounds and no detached-node writes.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
