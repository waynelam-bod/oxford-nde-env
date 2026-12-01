# Phase 05: Use host-compatible full-display route events

Back to [[plans/07-customization-architecture/overview]]

- Status: pending.
- Dependency: Phase 04.

## Goal

- Use host-compatible full-display route events. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Touch `print-deliver.service.ts` and its spec. Replace class-identity assumptions with structural EventType-compatible filtering at this boundary. Keep initial router.url handling, NavigationStart removal and NavigationEnd redirected full-display selection. BrowseNavigationService remains the reference and is not rewritten.

## Data structures

- `FullDisplayRouteState`: initial/entering/leaving status projected from host events; preserve current boolean semantics until parity evidence supports any further change.

## Verification

- Static: App typecheck and focused Print & Deliver spec. Run existing BrowseNavigationService unit spec as regression control.
- Runtime: Cover (1) plain host event objects with separate class identity, (2) direct full-display load, (3) start/end/redirect/cancel sequence preserving baseline behavior, (4) query-only changes. Run browse history E2E and ELD route-switch scenario; no extra observer or duplicate route store.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
