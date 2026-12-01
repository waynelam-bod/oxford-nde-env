# Phase 01 baseline and host contracts

Back to [[plans/07-customization-architecture/overview]]; protocol: [[plans/07-customization-architecture/testing]].

- Status: isolated harness captured; **real-host baseline and phase 01 acceptance pending**. Parent Item 8/ID 7 stays open; do not dispatch phase 02 from this evidence alone.
- Source: `662d94a`, with planning commit `46038dc` verified as an ancestor. Worktree initially clean. Phase 01 has no predecessor; planning evidence and historical browse/Print & Deliver notes were read. No primary-checkout or Noodle runtime mutation.
- Runtime code, public interfaces and dependency manifests are unchanged. This harness measures actual `TopbarAnnouncementService`, `PrintDeliverService` and `printDeliverUpdates` against synthetic inputs, not the full application.

## Environment and reproducibility

- Windows, Node 22.21.1, yarn 1.22.22, TypeScript 5.5.4, Playwright 1.65.1, esbuild 0.23.0 (existing transitive dependency). Browser/version and bundle/fixture SHA-256 are attached by the scenario. esbuild resolves the installed project compiler options; this is neither the Angular development server nor the production bundle.
- Chromium guest contexts; desktop 1440x900 and narrow viewport 390x844, default desktop user agent/device scale/touch behavior for both. No CPU/network throttling. Fresh document per trial; no host cache, HTTP data or authentication. A Playwright-fulfilled localhost page needs no running server.
- Five trials per viewport; six immutable fixtures (1/100/1000 cached deliveries x 10/100 neutral article nodes). Each trial initializes/disposes services six times; each fixture has ten unrelated store/DOM bursts and ten equal-content cache dictionary replacements plus direct transform probes. Thirty seconds idle at the largest fixture per trial. Warm samples are separate. No host navigation, actual record rendering or Angular module bootstrap is simulated.
- `CustomizationSample` contains only route category, fixture sizes, phase, counters, elapsed time and resource totals. Attachments contain numeric samples, hashes, viewport and tool versions; no JWTs, request URLs, page snapshots or credentials. Trace, screenshot and video are off.
- Counters: observer callback elapsed time (includes synchronous nested query work), document `querySelector` calls and matched results, store selector calls/emissions, dispatches, explicit transform probes/time, JSON serialization calls and >50ms long tasks. Cache-replacement serialization counts include both service work and direct probes. Selector calls are not memoized projector executions; matched results are not browser-internal nodes inspected.
- Resources count this fixture's active MutationObservers and store subscriptions, plus DOM nodes. Translation/router subscriptions, timers/frames, patch layers, heap/GC and custom-element injector retention are not measured. Timing boundaries include event-loop waits; callback time and direct-transform time are reported separately. Long-task delivery can cross phase boundaries; these counters do not establish attribution.

## Isolated numeric evidence (2026-12-01)

- Chromium `159.0.8154.6`; service bundle SHA-256 `0dd718d5ce0f51fc911212213f290b80eeec2ce0c720739235d12c405ee9a336`.
- Both viewports: all six sizes, five trials each (250 samples total). Each ten-burst sample had exactly 10 callbacks/document queries, zero selector emissions, serializations or dispatches. Callback time median 0-0.1ms, overall range 0-0.3ms. Ten dictionary replacements emitted ten selections and caused exactly `40 * cached deliveries` serializations (half service work, half direct probes), with zero dispatches.
- 30s idle: desktop median 30005.5ms [30001.1,30011.2], narrow median 30005.3ms [30002.2,30009.2]; zero callbacks/scans/dispatches/selector emissions. All measured post-destruction resources, callbacks and dispatches were zero. No long tasks occurred in measured phases. These statements apply only to the instrumented services.
- Times below are medians [min,max] across five trials, in milliseconds. Direct transform totals cover ten probes; burst elapsed includes timer waits and is not interaction latency. Small callback durations approach clock resolution; timing ranges often exceed 10% of median, so stabilize timing before applying regression thresholds. No before/after comparison is justified yet.

| Viewport | Deliveries/cards | Direct transform total | Cache-replacement elapsed | Unrelated-burst elapsed |
| --- | --- | --- | --- | --- |
| 1440 | 1/10 | 0.2 [0.1,0.5] | 49.0 [45.8,50.8] | 24.4 [23.9,27.8] |
| 1440 | 1/100 | 0.1 [0,0.3] | 48.6 [46.4,51.6] | 48.5 [46.5,53.2] |
| 1440 | 100/10 | 1.1 [0.8,2.0] | 51.3 [47.5,54.3] | 47.0 [44.5,50.9] |
| 1440 | 100/100 | 1.1 [0.8,2.0] | 50.2 [48.3,54.5] | 49.7 [43.9,52.0] |
| 1440 | 1000/10 | 8.9 [5.9,10.4] | 59.4 [52.3,62.5] | 45.9 [44.1,48.6] |
| 1440 | 1000/100 | 7.7 [5.3,8.7] | 57.4 [56.1,62.6] | 48.2 [45.8,50.2] |
| 390 | 1/10 | 0.3 [0.1,0.3] | 49.0 [44.5,49.9] | 25.3 [24.0,26.3] |
| 390 | 1/100 | 0.2 [0,0.2] | 46.3 [45.9,49.8] | 49.4 [45.3,52.3] |
| 390 | 100/10 | 1.4 [0.4,1.6] | 49.5 [45.9,50.9] | 47.4 [44.4,49.5] |
| 390 | 100/100 | 1.0 [0.5,1.1] | 49.2 [47.1,52.7] | 46.9 [46.0,51.0] |
| 390 | 1000/10 | 8.5 [6.8,10.1] | 59.3 [58.0,60.3] | 46.5 [44.7,49.2] |
| 390 | 1000/100 | 8.4 [5.2,11.2] | 57.2 [55.6,59.0] | 47.3 [45.3,47.7] |

- Fixture SHA-256 (input plus neutral-card count; invariant across trials):

| Deliveries/cards | SHA-256 |
| --- | --- |
| 1/10 | `d4ddba2e590aea7e4ea029dd952a6cc6a3a52051501f60eb11d742d2f0de30d4` |
| 1/100 | `4462988da8ef145e5caa17c41bbf8e8056655a1ea0a92b51bd47a883391ccc91` |
| 100/10 | `8d73c2ef8c931bd1419163903b0bdf1c785a5c813cd1f1b8226f706f6a4b56f4` |
| 100/100 | `fc474e088a6c5c1b6ba5381c7b0c67eceb118ca684e45c741f27fa157b67a2e7` |
| 1000/10 | `b8861663945a4926119c33f307e49d03ebebc2a2c9169927b6ac5bf5d9bc0dcb` |
| 1000/100 | `d7d3ad512215a58b868e1248463cd1e98503d2714d24f56b6ab7c16124ee4d7c` |

- Verification passed: app and Angular spec typechecks using the explicit yarn-node commands in testing.md; independent strict harness typecheck; Playwright discovery (two scenarios); focused Chromium run (two passed, 312.61s); phase/index links and planning-ancestor check. No pre-existing type errors in those scopes. Lint unavailable (no target); production build/unit suite not run for this evidence-only change.
- The first browser invocation failed because the sandbox cache lacked Chromium; the documented cache override resolved it. An intermediate run was interrupted after desktop passed to persist passing-test evidence with the default reporter. Final sanitized JSON samples are retained under `tmp/customization-baseline/*/customization-baseline.json`; the tables/hashes above are the checked-in numeric evidence. `git diff --check` is required before commit.

## Host contract inventory and confidence

| Contract | Evidence and limit |
| --- | --- |
| Six mappings | `customComponentMappings.ts`: `nde-browse-home-page`, `nde-logo`, `custom-announcements-loader`, `custom-topbar-announcement`, `custom-location-info-loader`, `nde-footer`. Source proves registration keys only. No fresh host evidence for append/replace semantics or per-record hook inputs. |
| Bootstrap ownership | `app.module.ts` reuses registered constructors and returns a fresh subclass per known lookup; unknown returns undefined. `bootstrap.ts` loads CSS before module bootstrap. Original-injector reuse, concurrent bootstrap and host shell ownership remain runtime characterization gaps. |
| Existing inputs | Logo `logos` and `alt`; chat `config`; location loader has no record input. Footer nests location/chat/record-message components. No supported per-record mapping can be inferred from these definitions. |
| Delivery store read | `print-deliver.service.ts`: `full-display.selectedRecordId`, `Search.entities[id].pnx`, `Delivery.entities`, `user.isLoggedIn`/`jwt`. Synthetic store exercises guest/no-dispatch and identity-preserving emissions; does not verify host selectors or reducers. |
| Delivery action | Existing service uses `[Merge-Delivery] Done merge physical Service links into delivery`, payload `{ delivery: { recordId, delivery } }`. Source comment cites host action `71996.uu` and `updateOne`; historical Print & Deliver evidence supports native rendering. Host version/action compatibility has not been reverified in this session. |
| Record classification | `record-type.service.ts` reads `Search.ids/entities`, direct/alma-suffix/PNX aliases; distinct ELD/LibGuides classifier from delivery eligibility. No new action or hook verified. |
| Browse | Existing `BrowseNavigationService` reads `browse-search` and dispatches `[Browse Search] Reset Browse Search`; historical browse evidence describes native landing-hook replacement. Fresh real-host Back/Forward/late-response verification pending. |
| Presentation anchors | Topbar queries `nde-header`; location queries `.getit-library-title`; footer owns loader/component mounts. These are DOM fallbacks, not proven supported host mappings. Scope/availability store fields and header/location native hooks are unverified. |

## Acceptance gaps

- The earlier network diagnosis is superseded by the bounded continuation below: upstream access works outside the execution sandbox. The current readiness blocker is a stable mixed real-host fixture, not proven upstream DNS failure. No deployment attempted; historical notes are not fresh acceptance.
- Pending: five comparable real-host desktop/mobile trials using the full route sequence and 30-second idle on each key route; actual module bootstrap/unmount, all watchers/patches/subscriptions, store scope/availability contracts, screenshots/accessibility, production transport and previously completed host rules.
- No browser speedup or full behavior parity is claimed. Retain current architecture until the relevant baseline/contract gate is met; final parent acceptance still belongs to phase 14.

## Bounded real-host continuation (2026-12-01)

- Source: `e2ce935`; reused its isolated evidence without rerunning measurements. Serialized phase-01 work only; runtime source, interfaces, manifests, backlog and phases 02-14 unchanged. Item 8/ID 7 stays open; completed Item 7 is untouched. `todos.md` is absent in this worktree; identity/status comes from the supplied adapter context.
- At 17:47 UTC, sandbox probes returned upstream/control `ENOTFOUND` and local `EACCES`. The same bounded guest probe outside the sandbox resolved upstream DNS, received upstream HTTP 200 in 114ms and control HTTPS 200 in 70ms; local port 4201 returned `ECONNREFUSED` in 5ms. These are connectivity diagnostics, not performance samples. No HTTP/HTTPS/ALL_PROXY environment configuration or Windows user proxy/PAC was present. `netsh winhttp show proxy` was unavailable; no system-proxy conclusion is inferred from it.
- The documented shim-free yarn proxy command compiled successfully outside the sandbox (development build hash `293ba30ccd9355b7`, reported compile time 36544ms). Guest Chromium rendered the upstream and local shell. Local readiness found header/logo/footer and custom chat with zero page errors; four HTTP 404 responses were counted but not attributed. The proxy was stopped after verification; no persistent service or deployment is part of this handoff.
- View `44OXF_INST:SOLO_NDE`; Chromium `159.0.8154.6`; final instrumented probe 1440x900, guest, no throttling, development proxy. Upstream release/version is not established. All six custom-element definitions and seven existing customization services were present in the remote footer injector. This proves instantiated definitions/services only, not append/replace semantics, per-record hook inputs, safe scope/availability selectors or native action compatibility.
- Native search is required for the checked fixture probes: direct entry to the existing hard-coded `harry` search URL returned success with zero records, while entering `harry` through the home input rendered 10 cached records/deliveries/cards (2 `ELDBOOKS`, 8 ordinary). A fresh native `JSTOR` search rendered 10 (9 `LIBGUIDES`, 1 ordinary). These bounded uninstrumented probes establish category availability separately; they are not a mixed fixture or five-trial baseline.
- Final instrumented gate (`tmp/customization-host-gate-sync/.../customization-host-preflight.json`) entered `harry OR JSTOR` through the native input and failed the explicit mixed-class assertion in 6.0s: 10 records, 10 deliveries, 10 cards, **10 ordinary / 0 ELD / 0 LibGuides**. Guest PNX fixture SHA-256: `e00ad3b57db2e13b8ad7de4825a92eb1038f1c7c4e626f50991ada3cdbaa90b0`. No long trials were started from this unsuitable fixture.
- Diagnostic cumulative counts from that one corrected run: home-ready 13 attributed observer callbacks, 39 document queries, 65 matched results, 4 active observers and 408 nodes; after ten neutral DOM bursts 57/125/252/4/408; mixed-search snapshot 102/221/442/4/1944. These include startup/background work; matched results are not inspected nodes. Attribution uses the local remote chunk's stack and has material overhead. Callback durations are deliberately excluded from acceptance: this is neither stable timing nor a before/after comparison.
- The test-only probe uses native-prototype-preserving observer instrumentation and synchronous host-state polling. Earlier experimental subclass instrumentation hid enumerable methods from Zone.js and invalidated callback evidence; async polling also admitted premature empty snapshots. Those attempts are excluded. The final observer/scan counts are partial: timers/frames, all subscriptions, selectors/projectors, transforms, patch depth, disposal, heap and long tasks still need lifecycle instrumentation. One test-owned store subscription is released before page cleanup. No raw state, URLs, JWTs or DOM snapshots are retained in the checked-in evidence.
- Fresh host field-name evidence: `Search.ids/entities/status/searchParams/selectedPageSize`, `Delivery.entities`, and `full-display.selectedRecordId/physicalServiceResponse/serviceInfo/getItLocations/getItOtherLocations/locationItemsMap/fullDisplayLoadingStatus`. Names alone do not prove scope/availability semantics or supported writes. Record classifiers ran against the actual host's cached PNX; no host action was invented or dispatched by the probe.
- Recovery prerequisite: establish a repeatable native guest search (or documented controlled host dataset) whose **same rendered page** includes ELD, LibGuides and ordinary records with stable counts/hashes. Set `OXFORD_BASELINE_QUERY` to that query and run the opt-in readiness gate once after the fixture/environment changes. Do not repeat the unchanged failed candidate or change runtime code to force it through. Then complete the missing lifecycle instrumentation and the five-trial desktop/mobile protocol in testing.md, including version, full route sequence, idle, teardown and supported host contracts. A passing readiness test alone never completes phase 01.
- Final verification passed: `yarn node node_modules/typescript/bin/tsc --noEmit -p tsconfig.app.json`; the equivalent `-p tsconfig.spec.json`; the independent strict harness typecheck in testing.md; Playwright `test tests/customization-lifecycle.spec.ts --list` (three scenarios); `git diff --check`. Real-host readiness **failed** the documented mixed-fixture assertion; no isolated trial was repeated. No lint target exists; production packaging and unrelated unit/E2E suites were not run for this test/documentation-only change.

## Changed-candidate discovery continuation (2026-12-01)

- Source: `8c02683`, initially clean assigned worktree. Read execute/brain methodology and the four phase-01 entrypoints; reused shipped isolated measurements. Scope remains Item 8/open ID 7, phase 01 alone. Runtime, interfaces, manifests, completed Item 7, primary checkout and Noodle state are unchanged; no refactor or deployment.
- The shim-free yarn proxy compiled outside the sandbox: development hash `2736b0d078407a72`, reported compilation 35923ms. Discovery used Chromium `159.0.8154.6`, view `44OXF_INST:SOLO_NDE`, 1440x900, fresh guest context per native search, no throttling. This is fixture discovery, not performance evidence; host release remains unknown.
- Added an opt-in bounded discovery scenario to `tests/customization-lifecycle.spec.ts`: three changed native candidates, two snapshots 1000ms apart per candidate; one additional fresh-context confirmation only for a complete, stable mixed candidate. Read-only host store subscription is released and each context closed. No host actions or controlled responses are injected. Classification uses each rendered card's full-display link to resolve its cached PNX, rather than counting all cached records as on-page evidence.
- All candidates rendered ten cards with ten cached records and ten deliveries. Both snapshots matched in counts and ordered rendered-PNX SHA-256, but **none established the prerequisite**. The hash includes `null` placeholders for unresolved cards; it is intentionally distinct from the earlier whole-cache hash and cannot prove completeness of unresolved data.

| Native candidate | Resolved cards | ELD / LibGuides / ordinary among resolved | Rendered-PNX SHA-256 (both snapshots) |
| --- | --- | --- | --- |
| Oxford reference | 7/10 | 0 / 1 / 6 | `a822110b1a4148d8d6ef0c3787ca425e6f7ae8515bfa8020709e78f3c8e11e66` |
| early English books | 10/10 | 0 / 2 / 8 | `3ba2bf0f7461d2c2fc597235701b207d5cf172f5f60777027f32e4b445470e78` |
| British history online | 10/10 | 0 / 1 / 9 | `91971a766d3d81189ff33fb4ec24f71fadf5b23ba1c688fee0237cd52d42c6bd` |

- `Oxford reference` is incomplete evidence: three cards did not resolve by full-display link, so their types are unknown; do not claim this page lacks ELD. The other two candidates fully resolved and lacked ELD. No candidate qualified for fresh-context confirmation. Stable snapshots within one query do not establish repeatability across sessions.
- Command: browser-cache override from testing.md, `$env:OXFORD_HOST_DISCOVERY='1'`, then `yarn node node_modules/@playwright/test/cli.js test tests/customization-lifecycle.spec.ts --grep 'real-host bounded mixed-fixture discovery' --workers=1 --output=tmp/customization-fixture-discovery`. One scenario failed its explicit no-verified-fixture assertion after 1.1 minutes. Sanitized JSON is under `tmp/customization-fixture-discovery/*/customization-fixture-discovery.json`; no raw PNX, record identifiers, request URLs, DOM snapshots or credentials were exported by the probe.
- `OXFORD_BASELINE_QUERY` was explicitly unset for discovery and remains unassigned. Readiness was **not run**: no concrete fixture improvement was verified. Removed its failed default fallback so an opt-in readiness run without an explicit verified query fails before host navigation. No unchanged retry, isolated rerun, five-trial protocol or further lifecycle instrumentation was attempted.
- Exact remaining prerequisite: a different native guest search or documented controlled host dataset with all ten rendered cards resolved, including at least one ELD, one LibGuides and one ordinary record on the same page; matching counts and ordered hashes in a fresh guest confirmation. Resolve unlinked cards before accepting a candidate that depends on them. Do not repeat these three candidates or `harry OR JSTOR` unchanged. Only then assign the verified query and run readiness once; on success, finish instrumentation and the full desktop/mobile protocol in testing.md.
- Owned proxy stopped with Ctrl+C after discovery; the command exited and no listener remained on port 4201. Phase 01 acceptance, phase 02 and parent completion remain gated.
- Focused final verification passed: strict independent harness typecheck using the full yarn-node command in testing.md; Playwright `test tests/customization-lifecycle.spec.ts --list` (four scenarios); `git diff --check`. Live discovery failed only its explicit no-verified-fixture assertion; no candidate timed out. No lint target exists. App/spec typechecks, production build and unrelated suites were not repeated for this test/documentation-only continuation; earlier passing results remain historical evidence.
