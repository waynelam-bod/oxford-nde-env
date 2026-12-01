# Phase 10: Scope topbar mounting and announcement refresh

Back to [[plans/07-customization-architecture/overview]]

- Status: pending.
- Dependency: Phase 09.

## Goal

- Scope topbar mounting and announcement refresh. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Touch topbar announcement service, component and existing spec (three files). Keep one mounted element, header replacement support and component-owned date timer/dismissals. Discover header outside Angular, then scope mount checks to relevant subtree changes. Refresh on meaningful completed route/view changes rather than every router event, preserving initial translation and exact start/end boundary refresh.

## Data structures

- `HeaderMountState`: owned element/header identity and discovery cleanup; current `Announcement` schema and dismissal identity unchanged.

## Verification

- Static: App typecheck and existing topbar spec with lifecycle/route cases. No translation schema or sanitization changes.
- Runtime: Prove (1) absent/delayed/replaced header, (2) many unrelated router/DOM events cause no refresh/remount, (3) announcement boundary/view/dismissal parity, (4) service destroy/re-init leaves one mount owner. Compare guest desktop/mobile screenshots and idle callback counts.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
