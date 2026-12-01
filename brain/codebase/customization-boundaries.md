# Customization boundaries

- `src/app/custom1-module/customComponentMappings.ts` exports six host mapping keys. `AppModule` guards custom-element registration; registered constructors retain the defining injector for the document lifetime. Service-local init guards do not establish cross-injector ownership.
- `SHELL_ROUTER` is host-owned. Browse uses `EventType` because host router events may have different class identities from remote imports. Keep history-navigation and late-response reset behavior when restructuring route streams.
- Host NgRX actions/selectors should drive data behavior. Supported native mappings are preferable to global DOM watchers. Do not infer a supported hook or action merely from a DOM selector name.
- AlmaRequest belongs to the host application's transport. A remote Angular HttpInterceptor cannot replace the early fetch/XHR boundary. XHR interception must precede host load handlers; retain the `open()` getter approach and production/proxy parity.
- Footer currently mounts record messages and the location loader across routes. Root-service destruction does not coincide with footer removal; pending per-card reads and presentation callbacks need explicit lifetime ownership.
- Backlog IDs are not unique: completed Item 7 (Google holdings) and open Item 8 (architecture) both use `7.`. Configured edit/done adapters match every row with the numeric ID. Use section identity and a section-only `NOODLE_TODOS_FILE` projection for edits; verify untouched sections and sync output. Never run done by bare ID 7.
- `brain/` and `todos.md` are ignored and absent in fresh worktrees. Read existing main-checkout guidance, work only in the assigned worktree, preserve indexes, and force-add intended planning artifacts for a requested commit.
- Architecture assessment and pending work: [[plans/07-customization-architecture/overview]].
