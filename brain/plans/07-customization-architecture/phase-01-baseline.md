# Phase 01: Capture baseline and host contracts

Back to [[plans/07-customization-architecture/overview]]

- Status: in progress; isolated evidence/harness shipped, real-host baseline acceptance pending. See [[plans/07-customization-architecture/baseline]] for results and remaining gates. Phase 02 must wait.
- Dependency: None; first implementation dispatch.

## Order 8 remediation boundary

- Current identity: adapter ID 8 / Item 8 / "Review the existing mechanism"; preserve completed Item 7. This update stops at planning. Existing isolated evidence and all acceptance gates remain valid at their stated scope; no baseline trials or host probes are repeated.
- Root causes: no verified same-page mixed host dataset; three unresolved cards in one candidate; discovery uses rendered-card mapping while readiness uses whole-cache classification/hashing. Stable whole-cache hashes cannot establish on-page coverage. See the read-only audit in [[plans/07-customization-architecture/baseline]] and the replacement entry protocol in [[plans/07-customization-architecture/testing]].

## Bounded remediation steps (future scheduling only)

1. **Next independently executable step: offline provenance audit.** Read existing repository/test documentation and available sanitized prior evidence only; do not start a browser/proxy or query the host. Update existing `baseline.md` with either one documented dataset/candidate manifest or an explicit missing-prerequisite report. Record the owner/source reference, environment/view/release, dated version or digest, guest access path, query/scope/sort/page-size, ten ordered record aliases and expected classifier categories, and supporting evidence for each. One pass, at most 30 minutes; stop on missing source/access. Current evidence supplies neither a verified ten-record manifest nor an owner-provided dataset. Do not invent either. Output is independently reviewable even if unavailable.
2. **Contract correction, separately scheduled after audit.** Test-only change to `tests/customization-lifecycle.spec.ts` plus `baseline.md`/`testing.md` (at most three files): make discovery and readiness share one fail-closed rendered-card resolver and ordered evidence schema. Cover off-page cache contamination, missing link/PNX and ambiguous aliases; no runtime classifier/interface changes. Typecheck the harness and list tests using the yarn commands in testing.md; no isolated measurement rerun. Do not enable live discovery until provenance and resolution prerequisites are met.
3. **Bounded fixture qualification, separately scheduled.** Choose the documented host dataset path or evidence-based native path in testing.md. Qualify at most one documented controlled dataset OR two evidence-backed new native candidates, with one fresh-context confirmation total; no guessing or exhausted queries. Record sanitized success/failure and stop. On failure, a changed dataset/contract/source is required before scheduling another attempt.
4. **Return to existing phase-01 gates only after qualification.** Assign `OXFORD_BASELINE_QUERY` only for a verified native query, or document and implement a separate test-only dataset entry adapter before readiness for a controlled dataset. Run corrected readiness once, then separately schedule missing instrumentation/full protocol. A replay or synthetic fixture is diagnostic only; real-host contracts, five-trial desktop/mobile evidence and phase acceptance remain outstanding.

- Stop this order after the planning commit and handoff. Steps above are briefs for scheduler reassessment, not dispatches or approval of dependent phases.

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
