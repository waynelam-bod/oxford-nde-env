# Phase 09: Limit record presentation work to changed contexts

Back to [[plans/07-customization-architecture/overview]]

- Status: pending.
- Dependency: Phase 08 and phase-01 hook evidence.

## Goal

- Limit record presentation work to changed contexts. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Touch `record-message.component.ts`, its spec and at most one narrow renderer/selector helper. Keep store selectors responsible for classification and message choice. Use a proven additive native hook if it preserves layout; otherwise observe only active results/detail roots and added/replaced cards. Replace outerHTML signatures with input identity and explicit presentation state. Acquire/reacquire roots through bounded, filtered discovery; no permanent full-document renderer.

## Data structures

- `RecordPresentation`: record identity, message key/text/red flag, availability label and anchor identity. Root discovery is separate from domain decisions, not a shadow host store.

## Verification

- Static: App typecheck and focused component specs. Run record selection/cancellation regressions; no blanket OnPush conversion.
- Runtime: Cover (1) unrelated DOM bursts, (2) cards inserted/recycled with unchanged document ID, (3) detail/search duplicate suppression and every message rule through fixture table, (4) host root replacement and availability aria/text restoration. Compare screenshots and scan/callback totals. Prefer NgRX for availability if a verified action/state path exists; retain narrow text rendering only when unsupported.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
