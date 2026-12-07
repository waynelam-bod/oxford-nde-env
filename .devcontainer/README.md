# Development container

Install Docker and the VS Code Dev Containers extension, open this repository,
and choose **Dev Containers: Reopen in Container**. The first creation installs
the Yarn lockfile; later rebuilds reuse the container's separate `node_modules`
volume. On Windows, keeping the checkout in the WSL filesystem improves bind
mount performance. The whole repository is available in the container.

The existing `build-settings.env` configures the build, and the proxy target is
defined in `proxy/proxy.const.mjs`. Start the proxy from the container with:

```sh
yarn start:proxy --host 0.0.0.0
```

VS Code forwards port 4201. Open
`http://localhost:4201/nde/home?vid=44OXF_INST:SOLO_NDE&lang=en`.
Run a build with `yarn build`. Unit tests use Chrome; configure `CHROME_BIN`
and an appropriate headless Chrome installation before running
`yarn test --watch=false --browsers=ChromeHeadless --reporters=progress`.
The progress reporter avoids an existing incompatibility between Jasmine 6
and the HTML reporter. Playwright tests require
their browser installation, a running proxy, and, for authenticated cases, local
test credentials in the existing `.env` file. Never commit credentials.

The container follows the LIBIS devcontainer approach without its archived
repository's privileged Docker-in-Docker setup. Node 22 is compatible with this
project's Angular 19; review the image and lockfile together when upgrading.
Angular is pinned to 19.1.3, the version observed on Oxford's PSB host; the
pinned LIBIS shared-state release declares Angular and NgRx 19 peers. Check
the actual Primo host and run host integration tests before upgrading either
side or expanding use of the package.
