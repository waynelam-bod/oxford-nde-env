const fs = require('node:fs');

const packageName = '@libis/primo-shared-state';
const releaseBase = 'https://github.com/libis/primo-shared-state/releases/download';
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function releaseUrl(version) {
  if (!versionPattern.test(version)) {
    throw new Error(`Invalid release version: ${version}`);
  }
  return `${releaseBase}/${version}/libis-primo-shared-state-${version}.tgz`;
}

function checkRelease(release, currentUrl) {
  if (release.draft !== false || release.prerelease !== false) {
    throw new Error('Expected a published stable release');
  }
  const version = release.tag_name;
  const url = releaseUrl(version);
  if (!Array.isArray(release.assets) ||
      release.assets.filter(asset => asset.browser_download_url === url).length !== 1) {
    throw new Error(`Expected exactly one release asset at ${url}`);
  }

  const match = typeof currentUrl === 'string' &&
    currentUrl.match(/^https:\/\/github\.com\/libis\/primo-shared-state\/releases\/download\/([^/]+)\/libis-primo-shared-state-\1\.tgz$/);
  if (!match) {
    throw new Error(`Unexpected ${packageName} dependency URL: ${currentUrl}`);
  }
  releaseUrl(match[1]);
  const latestParts = version.split('.').map(BigInt);
  const currentParts = match[1].split('.').map(BigInt);
  const difference = latestParts.findIndex((part, index) => part !== currentParts[index]);
  const update = difference !== -1 && latestParts[difference] > currentParts[difference];
  return { version, url, update };
}

if (require.main === module) {
  const release = JSON.parse(fs.readFileSync(0, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const result = checkRelease(release, manifest.dependencies[packageName]);
  if (!process.env.GITHUB_OUTPUT) {
    throw new Error('GITHUB_OUTPUT is required');
  }
  fs.appendFileSync(process.env.GITHUB_OUTPUT,
    `update=${result.update}\nversion=${result.version}\nurl=${result.url}\n`);
}

module.exports = { checkRelease };
