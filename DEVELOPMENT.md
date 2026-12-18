# Oxford NDE custom module development

This guide covers the Oxford-specific development workflow. Keep these notes
separate from the upstream-derived `README.md`.

## Relationship to the upstream repository

This Oxford project and
[ExLibrisGroup/customModule](https://github.com/ExLibrisGroup/customModule)
are not currently aligned for a wholesale merge. The local
[package.json](./package.json) uses Angular 19.1.3 and NgRx 19.0.0, while
`upstream/main` currently uses Angular 18.2.x and NgRx 18.1.x. Merging its
dependency and build configuration directly could downgrade the framework
stack and conflict with this project's Angular 19 setup.

The upstream project is a generic custom module, whereas this repository includes Oxford-specific component mappings,
services, request customizations, and proxy behavior. Taking upstream versions
of those shared files wholesale could discard or break Oxford functionality.

Treat any deliberate framework-version change as
a separate migration, with its own dependency updates and validation.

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

## UI customization priority

Choose the least invasive approach that meets the requirement, consider minimize overhead and footprint added to the response time of processing of the system:

1. Use CSS/SCSS for presentation when it meets the requirement without
   compromising semantics, keyboard order, or accessibility.
2. Use the host NgRx store and supported native NDE component mappings for
   data-driven behavior and extension points.
3. Use a route-gated service, such as `FinesPaymentMessageService`, when those
   approaches are insufficient. Scope any DOM observation to the smallest
   suitable host and disconnect it when no longer needed.
4. Observe `document.body` only when no suitable narrower alternative exists;
   bound the observer's lifetime. Route gating does not eliminate the need to
   scope observation.
5. Rewrite responses only as a last resort, including XHR, fetch, and proxy
   response rewriting.

## Reading Primo shared state

Thanks to LIBRIS, we use `@libis/primo-shared-state`'s `PrimoStateService` facade for state domains
it exposes instead of building duplicate selectors against raw store state.
Inject the facade and use the domain's Observable, Signal, or Promise API as
appropriate:

```typescript
class ExampleCustomization {
  constructor(private readonly primo: PrimoStateService) {}

  readSharedState(): void {
    const docs$ = this.primo.search.selectAllDocs$();
    const requests$ = this.primo.account.selectRequestsList$();
    const jwt$ = this.primo.user.selectJwt$();
  }
}
```

The facade groups state under `search`, `filters`, `user`, `config`, `entity`,
and `account`. Prefer these typed APIs over `Store.select()` or the package's
deprecated direct `*StateService` injections when a domain API exists. Account
state is read-only: the host owns account requests and other ILS mutations.

Use `Store` selectors only for host-owned slices that the shared-state package
does not expose (for example `Delivery`, `full-display`, or `browse-search`),
and dispatch host actions only when the customization must integrate with a
host reducer. Keep those selectors narrow and preserve host ownership rather
than recreating shared-state APIs locally.

The **Update Primo shared state** GitHub Actions workflow checks for a newer
stable LIBIS release weekly and can also be run manually. It opens or updates a
pull request with the release asset URL and `yarn.lock`; installs stay pinned
until that pull request is merged. Enable Actions and allow GitHub Actions to
create pull requests in the repository settings. The workflow needs contents
and pull-request write permissions. Pull requests created with `GITHUB_TOKEN`
do not normally trigger other workflows, so run any required checks separately.
Review the upstream release, build and test the change, and verify compatibility
with Oxford's Primo host before merging.

For account request-line updates, read the requests list, list counter, and
offset from the same host account state snapshot: the shared-state facade does
not expose the list counter or offset. Preserve both when dispatching the host
request-list action.

## Oxford-specific customizations

| Name                                               | Description                                                                                                                                              | Notes                                                                                                                                                                         | Tests available                                                                                                                                                                         |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NDE integration and component registration         | Exposes Oxford Angular components as custom elements at Primo NDE extension points and starts shared customization services.                             | The host owns routing and NgRx; registrations are in `customComponentMappings.ts`.                                                                                            | Yes: component/startup smoke tests in `tests/oxford-components.spec.ts`; lifecycle checks in `tests/customization-lifecycle.spec.ts`.                                                   |
| Logos and asset paths                              | Renders SOLO and Bodleian logos and resolves package-relative image URLs for the footer and NDE logo.                                                    | `AssetBaseService` uses generated build settings; local proxy serves the corresponding assets.                                                                                | Partial: `asset-base.service.spec.ts` checks service construction; `tests/oxford-components.spec.ts` checks loaded logo and favicon assets.                                             |
| Oxford layout and theme styles                     | Applies Oxford-specific styling to Primo layout areas and provides a Material theme bundle.                                                              | Layout styles are in `src/style/layout/`; Material theme styles are in `src/app/styles/` and are emitted separately as non-injected `custom.css`.                             | Partial: `tests/login-layout.spec.ts` checks login method icons and responsive layout; no visual regression test found.                                                                   |
| Request form field ordering                        | Reorders Request dialog fields so Item Description precedes Request Type and Terms of Use; shows the digitization general-use notice first when present. | CSS ordering is in `src/style/layout/_details.scss` and targets the host form's `data-qa` fields; it changes presentation only.                                               | No dedicated test found.                                                                                                                                                                |
| ILL request caveat                                 | Shows a translated caveat on the ILL request form.                                                                                                       | Uses the `nde-ill-request-top` mapping, `fulldisplay.constants.ill_caveat`, and a scoped ILL host observer.                                                                 | Yes: `ill-caveat.component.spec.ts` covers sanitization, placement, dynamic form appearance, and cleanup.                                                                              |
| Footer and live chat                               | Provides the Oxford footer, Bodleian logo, LibraryH3lp chat, record-message component, and location-info loader.                                         | Registered as `nde-footer`; chat opens the LibraryH3lp service.                                                                                                               | Partial: `tests/oxford-components.spec.ts` checks footer and chat element presence and the footer logo; chat behavior has no dedicated test.                                            |
| Homepage banner                                    | Selects a configured background image and changes it when a library scope is selected.                                                                   | Reads `fulldisplay.constants.home_banner`; retries when Primo rebuilds the page DOM.                                                                                          | No dedicated behavior test found. The lifecycle suite checks service readiness only.                                                                                                    |
| Homepage announcements                             | Inserts translated announcement content into the Primo homepage announcement area.                                                                       | Reads `fulldisplay.constants.nde_announcements`.                                                                                                                              | Partial: `tests/oxford-components.spec.ts` checks the loader and visible announcement list; translated content behavior has no dedicated test.                                         |
| Top-bar announcements                              | Shows scheduled, dismissible messages for the matching Primo view.                                                                                       | Reads `fulldisplay.constants.general_message`; validates dates and sanitizes rendered HTML.                                                                                   | Yes: `topbar-announcement.component.spec.ts` covers filtering, timing, sanitization, dismissal, and mounting.                                                                           |
| Browse guidance                                    | Replaces the browse landing placeholder and resets stale browse results when returning to the landing page.                                              | Uses the host's browse hook and NgRx lifecycle rather than adding a second route implementation.                                                                              | Yes: `browse-navigation.service.spec.ts` and `tests/browse-help.spec.ts`.                                                                                                               |
| Library location information                       | Adds configured info buttons beside matching library titles in location cards.                                                                           | Names and links are maintained in `src/app/config/library-info.config.ts`.                                                                                                    | No behavior test found; `tests/customization-lifecycle.spec.ts` checks loader readiness only.                                                                                           |
| Record classification and messages                 | Classifies LibGuides and Electronic Legal Deposit records, adjusts online-access wording, and displays configured record messages.                       | Uses the Primo host's shared store and translations; the record message component mounts in the footer.                                                                       | Partial: `record-type.service.spec.ts` covers classification; `tests/account-record-customizations.spec.ts` checks LibGuides store access, but message rendering has no dedicated test. |
| Pickup-location filtering and labels               | Filters blacklisted pickup options and transforms labels with configured prefixes, replacements, appends, or removed text.                               | Translation keys are `request_blacklist` and `request_label_rules`. Production XHR interception and the local proxy response override are separate paths.                     | No dedicated transformation test found; `tests/customization-lifecycle.spec.ts` checks interceptor readiness only.                                                                      |
| Account request-line adjustment                    | Removes the Scan & Deliver pickup line from photocopy account requests.                                                                                  | An account-request customization; independent of search and full-display record customizations.                                                                               | Yes: `account-record-customization.service.spec.ts` and `tests/account-record-customizations.spec.ts`.                                                                                  |
| Search brief and full-display record customization | Hides Google Resources holdings, marks BOUND holdings unavailable, and adds validated LibGuides eDelivery links to availability cards.                   | Transforms search and delivery record data; these changes are not part of the Account requests page.                                                                          | Yes: `account-record-customization.service.spec.ts` and `tests/account-record-customizations.spec.ts`.                                                                                  |
| Fines payment notice                               | Adds Oxford payment guidance after fines results and removes it when leaving the fines page.                                                             | Active only on the Primo account fines route.                                                                                                                                 | Yes: `tests/account-record-customizations.spec.ts` checks the notice on the fines page.                                                                                                 |
| ELD Print & Deliver                                | Adds a Print & Deliver service card for eligible signed-in Electronic Legal Deposit records and removes stale generated links.                           | Requires valid record metadata, destination configuration, and the authenticated user's JWT. Browser coverage uses `.env`, staging, and Alma local login; SSO is unsupported. | Yes: `print-deliver.service.spec.ts` and authenticated `tests/print-deliver.spec.ts`.                                                                                                   |
| Google Tag Manager                                 | Loads the configured GTM container once unless it is already present in the host.                                                                       | Consent, GA4 configuration, and page-view verification remain deployment prerequisites; see the Google Tag Manager section below.                                            | Partial: `google-tag-manager.service.spec.ts` covers initialization, duplicate detection, and load errors; live analytics and consent require separate verification.                   |
| Local proxy and Alma customization assets          | Rewrites local customization asset routes and supplies Oxford favicon, logo, icon, and homepage asset paths during development.                          | Proxy target is set in `proxy/proxy.const.mjs`; local proxy and production host behavior are not interchangeable.                                                             | Partial: `tests/oxford-components.spec.ts` covers local asset routes, manifest, footer logo, and favicon; config-merge behavior has no dedicated test.                                  |

## Start local development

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

   This should rebuilt automatically, refresh the page to see them without restarting
   the proxy.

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
`ASSET_BASE_URL`, `INST_ID`, and `VIEW_ID`. The `prebuild.js` script uses them
to generate environment files and configure the remote entry. Keep local
credentials in `.env`; do not commit credentials or other secrets.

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
verify the fixes. Assess the Oxford customizations separately from issues
owned by the upstream Primo host, and do not start another server on port
4201 if the existing development server is available.

## Google Tag Manager

The custom module loads container `GTM-5955V2S` at startup unless the host has
already loaded it. Configure a Google tag with the GA4 measurement ID and enable
history-based page changes in GA4; do not also add a separate history-change
page-view tag. The container ID alone does not configure GA4.

Before deploying, configure and verify the applicable consent controls and
review URLs and page titles for personal or sensitive data. This module does
not implement a consent manager. In GTM Preview and GA4 DebugView, verify the
initial page and subsequent navigation each produce one page view. The module
loads asynchronously, so also check navigation during startup.

## Verify changes

For CSS-only changes, do not create tests. Verify the affected styling in the
browser, including responsive and accessibility behavior where relevant.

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
