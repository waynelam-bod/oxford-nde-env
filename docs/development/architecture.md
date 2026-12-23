# Architecture and host boundaries

## System overview

This Angular application is a Module Federation remote loaded by the Alma Primo
NDE host. It registers custom elements for NDE extension points. The
selector-to-component mapping lives in
[`customComponentMappings.ts`](../../src/app/custom1-module/customComponentMappings.ts);
[`AppModule`](../../src/app/app.module.ts) creates those elements and starts
Oxford customization services.

The Primo host owns its router, NgRx store, and request transport. Prefer its
supported component mappings and shared state over duplicate routing, store, or
DOM-watcher logic. See the [customization priority](../../DEVELOPMENT.md#ui-customization-priority)
when choosing an implementation mechanism.

## Upstream boundary

This Oxford project and
[ExLibrisGroup/customModule](https://github.com/ExLibrisGroup/customModule)
are not currently aligned for a wholesale merge. This project uses Angular
19.1.3 and NgRx 19.0.0, while upstream currently uses Angular 18.2.x and NgRx
18.1.x. Merging upstream dependency or build configuration directly could
downgrade the framework stack. Oxford-specific component mappings, services,
request customizations, and proxy behavior also differ from the generic module.

Treat framework-version changes as a separate migration with dependency
updates and validation. Review shared upstream files individually; do not
replace them wholesale.

## Host state and transport

- Use `@libis/primo-shared-state`'s `PrimoStateService` facade for exposed
  domains (`search`, `filters`, `user`, `config`, `entity`, and `account`).
  Prefer its typed Observable, Signal, or Promise APIs over raw `Store.select()`
  or deprecated direct state-service injections.
- Use narrow host-store selectors only for slices the facade does not expose,
  such as `Delivery`, `full-display`, or `browse-search`. Dispatch host actions
  only when behavior must integrate with a host reducer. The host owns account
  requests and other ILS mutations.
- When updating account request lines, read the requests list, list counter,
  and offset from the same host account-state snapshot. The shared-state
  facade does not expose the counter or offset; preserve both when dispatching
  the host request-list action.
- The **Update Primo shared state** GitHub Actions workflow checks weekly for a
  newer stable LIBIS release and can also be run manually. It opens or updates
  a pull request with the release asset URL and `yarn.lock`; dependencies stay
  pinned until that pull request is merged. Review the upstream release, build
  and test the change, and verify compatibility with Oxford's Primo host before
  merging. The workflow requires Actions and GitHub Actions pull-request
  creation to be enabled, plus contents and pull-request write permissions.
  Pull requests created with `GITHUB_TOKEN` do not normally trigger other
  workflows, so run any required checks separately.
- Primo API requests such as AlmaRequest are made by the host, not this remote's
  Angular `HttpClient`. A remote Angular `HttpInterceptor` cannot intercept
  them. Production XHR interception and local proxy response rewriting are
  separate integration paths; preserve both when changing request behavior.
- If XHR interception is required, it must be installed before host listeners
  read the response. See the
  [response-rewriting guidance](../../brain/codebase/customization-boundaries.md)
  and [pickup-location notes](../../brain/codebase/pickup-location-customization.md).

## Ownership and lifecycle

- Treat `SHELL_ROUTER` and host globals as host-owned; do not dispose them.
- Custom-element definitions live for the document lifetime and cannot be
  unregistered. Reusing an existing constructor may retain its original
  injector, so account for ownership when changing bootstrap or registration.
- Prefer supported host hooks and mappings to DOM discovery. If DOM observation
  is necessary, scope it to the smallest host, bound its lifetime, and clean it
  up when its owner is removed.
- Route gating alone does not bound an observer's scope. Avoid a permanent
  `document.body` observer and avoid assuming that service destruction matches
  the lifetime of a host-mounted component.

## Code map

- `src/app/custom1-module/customComponentMappings.ts`: NDE selector mappings.
- `src/app/app.module.ts`: module setup and customization service startup.
- `src/app/services/`: host state integration and behavior services.
- `src/app/oxford/`: Oxford Angular components.
- `src/style/layout/` and `src/app/styles/`: host layout and theme styles.
- `proxy/`: local host integration and proxy response behavior.
- `tests/`: browser-level acceptance tests.

For the behavior and test coverage of each shipped customization, consult the
[customization inventory](./customizations.md).
