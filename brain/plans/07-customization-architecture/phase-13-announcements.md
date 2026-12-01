# Phase 13: Stop completed or destroyed announcement discovery

Back to [[plans/07-customization-architecture/overview]]

- Status: pending.
- Dependency: Phase 12.

## Goal

- Stop completed or destroyed announcement discovery. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Touch `announcements.component.ts` and its new spec. Fix one lifecycle boundary: do not create a watcher after immediate success; cancel queued animation-frame/fallback timeout and pending translation at completion/destroy. Preserve delayed discovery, 15-second give-up and one-shot HTML behavior. Do not introduce an observer framework to solve this local lifecycle gap.

## Data structures

- `AnnouncementDiscoveryState`: active/completed/destroyed and cancellable frame/timer/subscription handles.

## Verification

- Static: App typecheck and focused component tests using controlled DOM-ready and translation scheduling.
- Runtime: Cover (1) immediate target success, (2) delayed target, (3) target absent at 15s, (4) destroy before queued frame or translation completion. Compare guest home screenshot; require zero owned work after success/destroy and no later DOM write.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
