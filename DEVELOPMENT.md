# Oxford NDE development guide

This page is the entry point to Oxford-specific development guidance. Load only
the guide relevant to the task rather than reading every guide for every change:

- [Architecture and host boundaries](./docs/development/architecture.md): module
  structure, host integration, shared state, and architectural constraints.
- [Oxford customization inventory](./docs/development/customizations.md):
  customization behavior, implementation notes, and available tests.
- [Development and release workflow](./docs/development/workflow.md): local
  setup, code locations, accessibility, analytics, validation, and packaging.

This project is not aligned with upstream
[ExLibrisGroup/customModule](https://github.com/ExLibrisGroup/customModule) for
a wholesale merge. See the [architecture guide](./docs/development/architecture.md)
before taking upstream changes.

## UI customization priority

Choose the least invasive approach that meets the requirement, minimizing
processing overhead and footprint:

1. Use CSS/SCSS for presentation when it meets the requirement without
   compromising semantics, keyboard order, or accessibility.
2. Use the host NgRx store and supported native NDE component mappings for
   data-driven behavior and extension points.
3. Use a route-gated service, such as `FinesPaymentMessageService`, when those
   approaches are insufficient. Scope DOM observation to the smallest suitable
   host and disconnect it when no longer needed.
4. Observe `document.body` only when no suitable narrower alternative exists;
   bound the observer's lifetime. Route gating does not eliminate the need to
   scope observation.
5. Rewrite responses only as a last resort, including XHR, fetch, and proxy
   response rewriting.
