# Development and release workflow

## Local development

The supported setup is the VS Code Dev Containers extension with Docker:

1. Reopen this repository in the development container.
2. The container uses Node 22 and installs dependencies with
   `yarn install --frozen-lockfile` on first creation.
3. Start the Angular dev server and Oxford proxy:

   ```sh
   yarn start:proxy
   ```

4. In a separate terminal, start the development build watcher and leave it
   running alongside the proxy:

   ```sh
   yarn watch
   ```

   This rebuilds automatically; refresh the page to see changes without
   restarting the proxy.

5. Open the forwarded port 4201 using the Primo view configured in
   `build-settings.env`:

   ```text
   http://localhost:4201/nde/home?vid=<INST_ID>:<VIEW_ID>&lang=en
   ```

The proxy target is selected in `proxy/proxy.const.mjs` (currently Oxford
PSB). Primo pages and API calls are proxied to that host; the proxy serves the
local remote entry, homepage assets, and customization assets so local changes
can be tested in the host context.

`build-settings.env` supplies build values such as `ADDON_NAME`,
`ASSET_BASE_URL`, `INST_ID`, and `VIEW_ID`. `prebuild.js` uses them to generate
environment files and configure the remote entry. Keep local credentials in
`.env`; do not commit credentials or other secrets.

## Where to make changes

- Oxford UI and behavior: `src/app/oxford/`
- Global Primo layout and host-page styling:
  `src/style/layout/_*.scss`; these files are imported by `src/styles.scss`.
  Homepage responsive overrides use `_homepage.scss` and are also imported by
  `m3-theme.scss` for the remote's `custom.css` bundle.
- Theming and styling: prefer existing CSS custom properties from
  `src/style/layout/_default.scss` and reference them with `var(--token)`.
  When a new color is needed, define a named custom property in `_default.scss`
  and use that token instead of hard-coding the color in individual stylesheets.
- Homepage asset styling lives in `src/assets/homepage/homepage.css`, which is
  served separately from the Sass bundle. Use shared CSS tokens with fallbacks
  so it also renders correctly when the host has not loaded the token bundle.
  Primo scopes this stylesheet to `.home-page-container`; the search banner is
  outside that container, so its styles must go in `_homepage.scss` instead.
- Styles for an Oxford Angular component: its colocated
  `*.component.scss` file under `src/app/oxford/`. Record messages are inserted
  into the host page, so their active styles are in `src/style/layout/_results.scss`.
- Angular Material theme styling: `src/app/styles/m3-theme.scss` and
  `src/app/styles/_customized-theme.scss`. Angular builds the latter as a
  separate, non-injected `custom.css` bundle, as configured in `angular.json`.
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

## Accessibility

All user-facing development must meet WCAG 2.2 Level AA. For UI changes, use
the `wcag-accessibility` skill to audit the local development site in its Primo
host context, remediate findings in this project, and repeat the audit to
verify the fixes. Assess Oxford customizations separately from issues owned by
the upstream Primo host. Reuse an existing development server on port 4201
rather than starting another one.

For CSS-only changes, do not create tests. Verify the affected styling in the
browser, including responsive and accessibility behavior where relevant.

## Google Tag Manager

The custom module loads container `GTM-5955V2S` at startup unless the host has
already loaded it. Configure a Google tag with the GA4 measurement ID and
enable history-based page changes in GA4; do not also add a separate
history-change page-view tag. The container ID alone does not configure GA4.

Before deploying, configure and verify the applicable consent controls and
review URLs and page titles for personal or sensitive data. This module does
not implement a consent manager. In GTM Preview and GA4 DebugView, verify the
initial page and subsequent navigation each produce one page view. The module
loads asynchronously, so also check navigation during startup.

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
upload as an Alma custom package. JSON files are excluded from the ZIP; the
development build may still emit `asset-manifest.json` for local asset checks.
Check `build-settings.env` before packaging.

Do not treat a successful local build as a production deployment.

For a compile-only check that deliberately skips package lifecycle scripts,
use:

```sh
yarn ng build --configuration production
```

This does not run the packaging steps above.
