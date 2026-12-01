# Baseline, regression and verification protocol

Back to [[plans/07-customization-architecture/overview]]

## Commands

- App typecheck: `yarn node node_modules/typescript/bin/tsc --noEmit -p tsconfig.app.json`.
- Specs typecheck: `yarn node node_modules/typescript/bin/tsc --noEmit -p tsconfig.spec.json` (record pre-existing failures separately).
- Focused Karma: `yarn node node_modules/@angular/cli/bin/ng.js test --watch=false --browsers=ChromeHeadless --reporters=progress --include=src/app/oxford/print-deliver/print-deliver.service.spec.ts`. Replace `--include` with each touched spec; use `yarn test --watch=false --browsers=ChromeHeadless --reporters=progress --include=<path>` when binary shims are available.
- Proxy: `yarn start:proxy --host 127.0.0.1`; shim-free equivalent `yarn node node_modules/@angular/cli/bin/ng.js serve --proxy-config ./proxy/proxy.conf.mjs --host 127.0.0.1`.
- E2E: `yarn node node_modules/@playwright/test/cli.js test tests/browse-help.spec.ts tests/print-deliver.spec.ts tests/oxford-components.spec.ts`. Future phase 1 adds `tests/customization-lifecycle.spec.ts`; run it for affected lifecycle phases. Configure `PLAYWRIGHT_BROWSERS_PATH` to the installed browser cache if needed.
- Package: `yarn build`; if shims unavailable, `yarn node prebuild.js`, then `yarn node node_modules/@angular/cli/bin/ng.js build`, then `yarn node postbuild.js`. Inspect generated-file changes; do not commit incidental generated config. Check the expected customization ZIP.
- `git diff --check` for each commit. No lint script or Angular lint target exists: report lint unavailable; do not add tooling as incidental work. Progress reporter avoids the known Jasmine HTML reporter incompatibility.

## Phase 1 baseline (required before optimization)

- Phase 01 environment/results and unverified host contracts: [[plans/07-customization-architecture/baseline]]. The isolated service scenario does not complete the host protocol below.
- Windows browser cache override: `$env:PLAYWRIGHT_BROWSERS_PATH='C:/Users/bodl3227/AppData/Local/ms-playwright'`; then `yarn node node_modules/@playwright/test/cli.js test tests/customization-lifecycle.spec.ts --workers=1 --output=tmp/customization-baseline`. The sandbox's default LOCALAPPDATA cache had no executable. Output under ignored `tmp/` avoids changing tracked `test-results/.last-run.json`.
- Independent harness typecheck (Angular spec tsconfig excludes `tests/`): `yarn node node_modules/typescript/bin/tsc --noEmit --strict --skipLibCheck --target ES2022 --module commonjs --moduleResolution node --esModuleInterop --types node tests/customization-lifecycle.spec.ts`. Discovery: `yarn node node_modules/@playwright/test/cli.js test tests/customization-lifecycle.spec.ts --list`.

- Add one Playwright lifecycle/performance scenario and a baseline report, max three files. Record commit, host version/view, Chrome version, device/viewport, throttling, cache mode, result/cache counts and fixture hashes. Use same build mode and host data for before/after; distinguish local dev from production artifact timings.
- Sequence home -> search with mixed ELD/LibGuides/ordinary records -> full display -> next record -> Locations expansion -> browse results -> empty browse via Back/Forward -> home. Repeat ten cycles after warm-up; include 30 seconds idle per key route and repeat bootstrap/unmount in an isolated harness. Run five comparable trials, report medians and ranges.
- Count custom observer callbacks, full-document scans, nodes inspected, pending timers/subscriptions, active patch layers, selector/projector runs, delivery transforms and dispatches. Use test-only instrumentation, not production logging. Measure callback total/self time, interaction latency, >50ms long tasks, DOM node count and heap after equivalent GC points where tooling permits; retain no secret-bearing snapshots.
- Use controlled immutable fixtures with 1/100/1000 cached deliveries and 10/100 rendered cards to isolate scaling from host/network variation. Include unrelated store actions and unrelated DOM bursts. Baseline concrete hook inputs and the store fields for scope/availability before choosing their migration path.
- Inspect the host customization contract for append/replace hooks, record inputs and header/location anchors; a selector name alone does not prove a safe hook. Record a supported store action if one exists. Use NgRX when proven; otherwise retain the narrow presentation adapter and record the gap.

## Performance and resource gates

- No unrelated state changes should dispatch delivery updates; unchanged selected metadata must reuse projections. Unchanged/unmarked cached entries must avoid deep serialization; dictionary-diff bookkeeping may still be O(N) when the host replaces the dictionary. Report that cost honestly.
- No routine whole-document rescan after anchor discovery. An unavoidable body-level discovery observer may inspect added/removed subtrees only, outside Angular; no feature renderer should run on unrelated changes. Reacquire replaced anchors without polling forever or losing delayed content.
- At most one active owner per patch/mount; after disposal, no owned timer/frame/subscription, observer callback or DOM write. Document-global custom-element registrations intentionally survive; no definition growth across cycles.
- Compare phase-specific median main-thread work and callback counts to baseline. Target >=50% fewer unrelated-burst scans and zero repeated deep delivery comparisons. These are acceptance targets, not observed results. Reject >10% median interaction/main-thread regression reproducible across five trials; if noise is that large, stabilize fixtures before drawing conclusions. No new attributable long tasks or monotonic retained-resource growth across cycles.

## Behavior parity matrix

| Area | Required regression evidence |
| --- | --- |
| Bootstrap | Same six keys and component inputs; unknown lookup undefined; fresh subclass behavior; repeated bootstrap and existing definition with original injector; shared pending/failed/loaded stylesheet. Dispose only remote-owned resources. |
| Delivery | Guest/login/logout/JWT refresh; late translations/services; duplicate and cached marker cleanup; record switches; immutable host action payload; original ELD card and exactly one following Print & Deliver card. Use existing six unit cases and real-host E2E. |
| Record messages | Every current ELD/LibGuides rule and precedence; ordinary record; late store/translation; recycled card, page removal and detail/search duplicate suppression. Same message HTML, red Downtime styling, Reading room access text/aria and ordinary Online Access restoration. |
| Routes | `/browse` and `/nde/browse`; exact harry query; Back/Forward/default plus late search response; structural host event objects; full-display start/end/cancel/redirect; query-only vid/lang changes. Do not retry completed item 2. |
| Presentation | Topbar date boundaries, view filtering, dismissal and header replacement; default/library banner, nonlibrary reset, delayed host and crossfade; announcements delayed/missing container; location known/unknown names, replacement and repeated footer mounts; logos/footer/chat links. |
| Transport | fetch string/URL/Request; URL query matching; unrelated request identity/body; malformed/empty/error payload; json/text XHR reads before/after DONE, repeated and dual-property reads, abort and instance reopen matched->matched/unmatched; later third-party wrapper survives release. Preserve observed native exceptions/response-type behavior. |
| Previously completed rules | Smoke-check Scan & Deliver pickup suppression, fines message, LibGuides external delivery, BOUND availability and GOOGL hiding on the configured host; these are not implemented in this TS tree. Record host configuration evidence; do not recreate them or infer closure from session numbers. |

- Take guest desktop/mobile screenshots for changed presentation and compare placement, labels and duplicates with baseline; assert accessibility names/links. Disable authenticated trace/video/screenshots because ELD href contains JWT. Use `.env` only through existing test login, never print credentials/URLs with JWT.
- Proxy response rewriting can mask a broken production interceptor. Transport tests must use raw fixtures without proxy rewriting, then exercise the actual host Request flow with the production bundle in an approved test environment. Do not claim production parity from local proxy/build alone; deployment is outside this plan's authorization.
- Final phase records actual command results and any unavailable runtime environment. Keep parent open if host parity or performance evidence is missing.
