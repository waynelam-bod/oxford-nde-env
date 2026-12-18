const assert = require('node:assert/strict');
const test = require('node:test');
const { checkRelease } = require('./check-primo-shared-state-release.cjs');

function release(version) {
  return {
    tag_name: version,
    draft: false,
    prerelease: false,
    assets: [{
      browser_download_url: `https://github.com/libis/primo-shared-state/releases/download/${version}/libis-primo-shared-state-${version}.tgz`
    }]
  };
}

function url(version) {
  return release(version).assets[0].browser_download_url;
}

test('updates only for a newer release', () => {
  assert.equal(checkRelease(release('2026.12.1'), url('2026.11.2')).update, true);
  assert.equal(checkRelease(release('2026.12.1'), url('2026.12.1')).update, false);
  assert.equal(checkRelease(release('2026.11.2'), url('2026.12.1')).update, false);
  assert.equal(checkRelease(release('2026.10.1'), url('2026.9.9')).update, true);
});

test('rejects invalid releases, assets, and current dependencies', () => {
  assert.throws(() => checkRelease(release('v2026.12.1'), url('2026.11.2')));
  assert.throws(() => checkRelease({ ...release('2026.12.1'), prerelease: true }, url('2026.11.2')));
  assert.throws(() => checkRelease({ ...release('2026.12.1'), assets: [] }, url('2026.11.2')));
  assert.throws(() => checkRelease(release('2026.12.1'), 'latest'));
});
