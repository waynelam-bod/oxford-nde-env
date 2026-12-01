# Customization architecture: Item 8, open backlog ID 8

- Status: planning complete; **phase 01 in progress, real-host baseline gate pending; phases 02-14 pending**. Isolated evidence: [[plans/07-customization-architecture/baseline]]. Planning baseline: `bbc34fe` (2026-12-01).
- Identity: current supplied adapter **ID 8**, section **Item 8**, title beginning "Review the existing mechanism". Older notes refer to ID 7; they are historical. `todos.md` is absent in this worktree. Section Item 7 is the separate completed Google holdings task and stays untouched. Never complete or dispatch by numeric ID alone.
- Planning checklist: [x] read brain principles and relevant notes; [x] inspect current source and unmerged evidence; [x] compare designs; [x] bound phases and verification; [x] link the open backlog entry.

## Context and scope

- Reduce customization work on the browser main thread without changing visible behavior, host integration or public interfaces. See [[plans/07-customization-architecture/evidence]] for observed mechanisms and confidence limits.
- Include bootstrap/custom elements, host NgRX reads/writes, transport interception, DOM discovery, routing and teardown. Favor host state and supported native mappings over DOM manipulation whenever they can express the behavior.
- Exclude new features, Angular/package upgrades, deployment, backlog renumbering, Noodle runtime changes and reimplementation of completed backlog work (including failed order 2, now done).
- Preserve `bootstrapRemoteApp(options)` and its promise result, `AppModule({providers,shellRouter})`, `getComponentRef` subclass behavior/unknown result, all six mapping keys, component inputs, service entry methods, translations, DOM classes, accessibility, HTML policy, URLs and timing semantics.
- Preserve separate record classifiers: Print & Deliver eligibility differs deliberately from record-message classification. Preserve guest/login/logout/JWT cleanup, ELD card ordering, browse Back/Forward plus late-response reset, banner random/library selection and crossfade, announcement dates/dismissal, links/chat and location-button layout/click isolation.

## Constraints and alternatives

| Approach | Assessment |
| --- | --- |
| Add debounces to existing global watchers | Low migration cost; retains whole-page scanning, stale callbacks and injector ownership problems. Insufficient as the target. |
| Replace everything with host NgRX reducers/effects and native hooks | Best where supported; remote cannot assume ownership of host reducers, request transport or undocumented hook inputs. Do not invent host actions or replace whole host components. |
| Thin host-state adapters plus narrow DOM fallbacks (chosen) | Memoized selectors/pure transforms decide behavior; supported host actions render data changes. Existing mappings render extension content. DOM fallback discovers only missing presentation anchors, is scoped, cancellable and owned. |

- From scratch, each behavior would have one data source, one mounting owner and one disposal boundary. Migrate toward that incrementally; avoid a new generic plugin framework, duplicated shadow store or permanent central body observer.
- Keep early network initialization in the module constructor. A remote Angular HttpInterceptor does not intercept the separate Primo application's requests. Keep the XHR getter strategy installed during `open()`; a `send()`/`load` listener is too late.
- Custom-element definitions live for the document and cannot be unregistered. Reusing an existing constructor may retain its original injector; characterize this before changing bootstrap ownership. Never dispose `SHELL_ROUTER` or native globals owned by another consumer.
- No claim of measured speedup yet. Phase 1 establishes timings and hook feasibility; apply only optimizations that pass behavior parity and the performance gates. Retain a bounded fallback when a host hook/state contract is not proven.
- Applicable skills: `plan`, `brain`, `execute` for future implementation, `review` for final review; `.github/skills/primo-response-rewriting/SKILL.md` for transport phases. Installed Noodle skills cover workflow, not Angular profiling; use repository Angular 18/NgRX 18/RxJS 7 conventions and direct host evidence.

## Dispatch order

- Order 8 is planning remediation only. The next independently executable step is the offline fixture-provenance audit in [[plans/07-customization-architecture/phase-01-baseline]]; scheduling must reassess before execution. No phase 02 dispatch, phase 01 acceptance or parent completion is authorized by this plan.
- Use the exact section/title and this path in every dispatch. Do not mark the parent done until final acceptance.
- Execute sequentially in the linked order. Each phase ships independently with its own focused tests and conventional commit. Thirteen small implementation phases separate global transport, data and presentation risks; phase 14 is acceptance only.
- [ ] [[plans/07-customization-architecture/phase-01-baseline]]
- [ ] [[plans/07-customization-architecture/phase-02-bootstrap]]
- [ ] [[plans/07-customization-architecture/phase-03-network-ownership]]
- [ ] [[plans/07-customization-architecture/phase-04-xhr-reuse]]
- [ ] [[plans/07-customization-architecture/phase-05-routes]]
- [ ] [[plans/07-customization-architecture/phase-06-delivery]]
- [ ] [[plans/07-customization-architecture/phase-07-record-selection]]
- [ ] [[plans/07-customization-architecture/phase-08-record-cancellation]]
- [ ] [[plans/07-customization-architecture/phase-09-record-rendering]]
- [ ] [[plans/07-customization-architecture/phase-10-topbar]]
- [ ] [[plans/07-customization-architecture/phase-11-location]]
- [ ] [[plans/07-customization-architecture/phase-12-banner]]
- [ ] [[plans/07-customization-architecture/phase-13-announcements]]
- [ ] [[plans/07-customization-architecture/phase-14-acceptance]]

## Verification and handoff

- Order 8 integration check (2026-12-01): `git worktree list` reports the primary checkout on documented target `main` and the assigned `8-0-task` worktree, both initially at `db4eb0c`. Read-only policy evidence: `brain/codebase/noodle-codex-managed-policy.md` in the primary checkout (absent in this worktree). No primary checkout or Noodle state edits. A separate `git -C ../.. symbolic-ref --short HEAD` was denied by the execution environment; branch confirmation comes from worktree inventory, not that command.
- Order 7 merge check exited 128. The prompt reports the primary branch changed to main; this removes the known branch mismatch but does not prove the merge check repaired. The exact failed command/stderr is unavailable in the supplied evidence. Merge prerequisite remains unresolved: scheduler/integrator must inspect that failure and verify the configured target before any retry; do not rerun the unchanged failed check or merge here.
- Current remediation verification is documentation-only: validate changed wikilinks and index reachability, inspect the intended-file diff, run `git diff --check`, and commit planning artifacts. Historical commands/results below are not new execution claims.
- Order 8 results: PowerShell wikilink validation passed (30 links across four changed plans); unchanged root/plans indexes reach this overview and its phase/baseline/testing links. Full four-file diff reviewed; `git diff --check` passed. `git worktree list` reconfirmed primary `main` before handoff. Runtime tests/build/lint were not run for this documentation-only remediation. No brain files were added/removed, so indexes require no edits.
- Commands, baseline protocol, parity matrix and performance gates: [[plans/07-customization-architecture/testing]]. No implementation or Noodle state mutation belongs to this planning session.
- Planning validation: app typecheck passed using `yarn node node_modules/typescript/bin/tsc --noEmit -p tsconfig.app.json`. Yarn 1.22.22 is available; `yarn exec tsc --noEmit -p tsconfig.app.json` failed because the linked dependencies expose no `tsc` binary shim. Use the explicit yarn-node commands in testing.md on this checkout.
- Historical acceptance for ELD and browse is context, not a fresh browser performance baseline. No browser timings, new UI checks or deployment claims are implied by this plan.
- Planning verification also passed spec typecheck (`yarn node node_modules/typescript/bin/tsc --noEmit -p tsconfig.spec.json`), phase-schema/link checks and duplicate-ID adapter sync. `git diff --cached --check` reports eight inherited whitespace lines because the previously ignored backlog is newly tracked; compare `git diff --no-index --check ../../todos.md todos.md` to check the actual single-row edit. Preserve other backlog content exactly.
- The configured edit adapter was run against a section-only temporary `NOODLE_TODOS_FILE` projection, then only that section was copied into this worktree's backlog. Sync confirms `(7, Item 7)=done`, `(7, Item 8)=open` with this plan. Main-checkout files and Noodle runtime state were untouched; merge this planning commit before dispatching phase 01.
