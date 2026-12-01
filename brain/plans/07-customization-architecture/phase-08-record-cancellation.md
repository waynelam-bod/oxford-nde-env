# Phase 08: Cancel record work with its rendering context

Back to [[plans/07-customization-architecture/overview]]

- Status: pending.
- Dependency: Phase 07.

## Goal

- Cancel record work with its rendering context. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Touch `record-message.component.ts` and new component spec. Make each card/detail context own its pending record and translation pipeline; cancel/replace it on recycle, route context removal or component destroy. Track all inner subscriptions, timers and generation checks. Retain current DOM anchors, message rules and rendering timing; this phase changes lifetime ownership only.

## Data structures

- `RecordRenderContext`: docId, host node, generation and cancellable work; component lifetime owns all contexts.

## Verification

- Static: App typecheck and focused component tests with delayed store/translation observables. Existing record selection tests remain passing.
- Runtime: Prove (1) late store arrival then destroy, (2) recycled card before translation arrival, (3) detail navigation/removal with pending read, (4) normal completion still renders once. Inspect teardown counters and guest screenshots. No callback may recreate a message after its host/context has gone away.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
