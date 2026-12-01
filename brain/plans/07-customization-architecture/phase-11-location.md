# Phase 11: Tie location decoration to active host roots

Back to [[plans/07-customization-architecture/overview]]

- Status: pending.
- Dependency: Phase 10 and phase-01 location hook/store evidence.

## Goal

- Tie location decoration to active host roots. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Touch `location-info.service.ts`, `location-info-loader.component.ts` and new service spec. Retain `initialize()` and existing library map/buttons. Add explicit acquisition/release for loader-owned work while preserving existing callers. Prefer a proven native location hook with store-derived library data; otherwise observe active locations roots and changed titles only. Build immutable lookup data once; ensure multiple loader instances cannot disconnect each other's work.

## Data structures

- `LocationDecorationLease`: owner count and active root; existing `LibraryInfo`/button attributes unchanged. Destroying one loader releases only its lease.

## Verification

- Static: App typecheck and focused service/loader lifecycle spec. Preserve flex child placement and `flexShrink` from current HEAD.
- Runtime: Prove (1) known/unknown title insertion and reused title, (2) repeated/multiple footer mount/unmount, (3) replaced locations root and delayed expansion, (4) exactly one button whose click opens the configured URL without expanding the card. Compare screenshots and root-scan counts on record 990133435610107026 and another known library.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
