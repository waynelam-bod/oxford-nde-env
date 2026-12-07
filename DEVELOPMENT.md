# Oxford NDE custom module development

This guide covers the Oxford-specific development workflow. Keep these notes
separate from the upstream-derived `README.md`.

## What this project does

This Angular application is a Module Federation remote loaded by the Alma
Primo NDE host. It registers custom elements for NDE extension points; the
mapping from host selectors to Angular components lives in
`src/app/custom1-module/customComponentMappings.ts`. `AppModule` creates those
elements and starts the Oxford customization services.

The Primo host owns its router, NgRx store, and request transport. Prefer the
host's supported component mappings and shared state over duplicate routing,
store, or DOM-watcher logic. The host component mappings are in
`src/app/custom1-module/customComponentMappings.ts`; shared services are
initialized in `src/app/app.module.ts`.

## Start local development

The supported setup is the VS Code Dev Containers extension with Docker:

1. Reopen this repository in the development container.
2. The container uses Node 22 and installs dependencies with
   `yarn install --frozen-lockfile` on first creation.
3. Start the Angular dev server and Oxford proxy:

   ```sh
   yarn start:proxy --host 0.0.0.0
   ```

4. Open the forwarded port 4201 using the Primo view configured in
   `build-settings.env`:

   ```text
   http://localhost:4201/nde/home?vid=<INST_ID>:<VIEW_ID>&lang=en
   ```

The proxy target is selected in `proxy/proxy.const.mjs` (currently Oxford
PSB). Primo pages and API calls are proxied to that host; the proxy serves the
local remote entry, homepage assets, and customization assets so local changes
can be tested in the host context.

`build-settings.env` supplies build values such as `ADDON_NAME`,
`ASSET_BASE_URL`, `INST_ID`, and `VIEW_ID`. The `prebuild.js` script uses them
to generate environment files and configure the remote entry. Keep local
credentials in `.env`; do not commit credentials or other secrets.

## Where to make changes

- Oxford UI and behavior: `src/app/oxford/`
- NDE selector-to-component registrations:
  `src/app/custom1-module/customComponentMappings.ts`
- Host integration and shared services: `src/app/app.module.ts` and
  `src/app/services/`
- Proxy behavior for local host integration: `proxy/`
- Browser-level acceptance tests: `tests/`

AlmaRequest behavior needs special care: the host owns that transport. Local
proxy response handling and production XHR interception are separate
integration paths; preserve their behavior together when changing pickup
location customizations.

## Verify changes

Run Angular unit tests in the container with Chrome available:

```sh
yarn test --watch=false --browsers=ChromeHeadless --reporters=progress
```

For Playwright acceptance tests, keep the proxy/dev server running in one
terminal and run tests in another:

```sh
yarn playwright test
```

Run a focused spec when appropriate, for example:

```sh
yarn playwright test tests/browse-help.spec.ts
```

Playwright tests that cover login-protected pages require a local `.env` file
with test credentials. SSO sign-in is not supported. Authenticated testing
works only when `proxy/proxy.const.mjs` points to the staging environment and
you sign in through Alma's local-login flow. Never commit `.env` or its
credentials.

## Build the Alma package

Run the package build from the development container:

```sh
yarn build
```

The `prebuild` lifecycle runs `prebuild.js`, which generates build settings
and configures the bootstrap/module-federation names. The Angular build writes
to `dist/custom-module`; the `postbuild` lifecycle renames that output to
`dist/<INST_ID>-<VIEW_ID>/` and creates the corresponding ZIP for manual
upload as an Alma custom package. Check `build-settings.env` before packaging.
Do not treat a successful local build as a production deployment.

For a compile-only check that deliberately skips package lifecycle scripts,
use:

```sh
yarn ng build --configuration production
```

This does not run the packaging steps above.
