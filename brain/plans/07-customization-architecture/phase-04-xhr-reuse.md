# Phase 04: Make XHR response cache belong to each open request

Back to [[plans/07-customization-architecture/overview]]

- Status: pending.
- Dependency: Phase 03.

## Goal

- Make XHR response cache belong to each open request. Ship this concern independently; preserve all baseline interfaces and visible behavior.

## Changes

- Touch `network-interceptor.service.ts` (or its phase-03 transport helper) and `network-interceptor.service.spec.ts`, at most three files. Treat XHR reuse as one lifecycle bug: invalidate old getter state on every open and share parsed/transformed data between supported response getters without changing their observed type/exception semantics. Do not replace the getter design with load handlers or attempt unrelated fetch metadata corrections.

## Data structures

- `XhrRequestState`: URL match, request generation, raw/parsed/transformed cache and ownership of instance descriptors.

## Verification

- Static: App typecheck; focused real-browser XHR specs, including current transform specs. Preserve matcher and transform exports.
- Runtime: Cover (1) repeated/dual-property reads, (2) matched->matched and matched->unmatched reopen, (3) pre-DONE and abort/error, (4) text/json and native unsupported getter exceptions. Verify Angular host consumes transformed value on its first load listener. Count parse/transform once per supported target response representation; unrelated request stays native.
- Use the commands and environment controls in [[plans/07-customization-architecture/testing]]. Revert the phase if parity fails; do not compensate with a second permanent implementation path.
