# Phase 01: Capture baseline and host contracts

Back to [[plans/07-customization-architecture/overview]]

- Status: in progress; isolated evidence/harness shipped, real-host baseline acceptance pending. See [[plans/07-customization-architecture/baseline]] for results and remaining gates. Phase 02 must wait.
- Dependency: None; first implementation dispatch.

## Goal

- Capture baseline and host contracts. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Add `tests/customization-lifecycle.spec.ts` and `brain/plans/07-customization-architecture/baseline.md`; touch `testing.md` only to record reproducible environment details. One repeatable scenario captures callback/scan/dispatch counts and host hook feasibility before changing runtime code.

## Data structures

- `CustomizationSample`: route, fixture size, phase, counters, duration and resource totals; no JWT or request URLs.

## Verification

- Static: Typecheck app and test harness as applicable; Playwright list/parse and focused lifecycle scenario. Report existing test typing problems separately; no unrelated lint setup.
- Runtime: Run the five-trial protocol in testing.md; capture guest desktop/mobile baseline. Check (1) idle/unrelated bursts, (2) repeated navigation/remount, (3) cache-size scaling, (4) actual supported mapping/store contracts. Check in sanitized numeric evidence; missing host access leaves performance conclusions pending. Shipping adds evidence/harness only.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
