# Phase 07: Select record data once per relevant store change

Back to [[plans/07-customization-architecture/overview]]

- Status: pending.
- Dependency: Phase 06.

## Goal

- Select record data once per relevant store change. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Touch `record-type.service.ts`, a `record-selectors.ts` boundary and selector spec. Preserve `getRecordTypeById`, `getCurrentRecordType`, classifier methods, alias precedence and empty-store waiting behavior. Use memoized Search entity/ID projections and bounded alias lookup caches released with the entity dictionary lifetime. Keep Print & Deliver eligibility separate.

## Data structures

- `RecordLookupSnapshot`: entities reference, IDs and alias lookup preserving exact-key-first and existing fallback order; `RecordType` unchanged.

## Verification

- Static: App typecheck; focused selector tests for (1) direct/alias IDs, (2) each classifier precedence via fixtures, (3) empty/delayed/missing records, (4) unrelated state identity stability.
- Runtime: Replay mixed result fixtures and cold direct full display; compare resolved record IDs/classification to baseline. Count one shared lookup projection per relevant dictionary version rather than one rebuild per card. Do not change rendered messages in this phase.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
