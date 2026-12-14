import { expect, test } from '@playwright/test';

const RENDER_TIMEOUT_MS = 60_000;
const TEST_TIMEOUT_MS = 150_000;

const HOME_URL =
  process.env.OXFORD_HOME_URL ??
  '/nde/home?vid=44OXF_INST:SOLO_NDE&lang=en';

async function expectExistsWithSlowRender(page: Page, selector: string): Promise<void> {
  await page.waitForSelector(selector, {
    state: 'attached',
    timeout: RENDER_TIMEOUT_MS
  });
}

test.describe('Oxford component render checks', () => {
  test.describe.configure({ mode: 'serial' });
  test.setTimeout(TEST_TIMEOUT_MS);

  test('startup: home URL is reachable', async ({ request }) => {
    const response = await request.get(HOME_URL);
    expect(response.ok()).toBeTruthy();
  });

  test('startup: development server accepts IPv4 loopback connections', async ({ request }) => {
    const response = await request.get('/remoteEntry.js');
    expect(response.status()).toBe(200);
  });

  test('startup: customization module and homepage are served locally', async ({ request }) => {
    for (const [customPath, localPath] of [
      ['/nde/custom/44OXF_INST-SOLO_NDE/remoteEntry.js', '/remoteEntry.js'],
      ['/nde/custom/44OXF_INST-SOLO_NDE/assets/homepage/homepage_en.html', '/assets/homepage/homepage_en.html'],
      ['/custom/44OXF_INST-SOLO_NDE/assets/homepage/homepage_en.html', '/assets/homepage/homepage_en.html'],
      ['/nde/assets/homepage/homepage_en.html', '/assets/homepage/homepage_en.html'],
      ['/nde/homepage.css', '/assets/homepage/homepage.css']
    ]) {
      const customResponse = await request.get(customPath);
      const localResponse = await request.get(localPath);
      expect(customResponse.status()).toBe(200);
      expect(localResponse.status()).toBe(200);
      expect(await customResponse.body()).toEqual(await localResponse.body());
    }
  });

  test('startup: asset manifest describes the local customization package', async ({ request }) => {
    const response = await request.get('/nde/custom/44OXF_INST-SOLO_NDE/asset-manifest.json');
    expect(response.status()).toBe(200);
    const manifest = await response.json();
    expect(manifest.files).toContain('remoteEntry.js');
    expect(manifest.files).toContain('assets/icons/favicon.ico');
    expect(manifest.files).toContain('assets/images/bodleian-logo-low.png');
    expect(manifest.directories).toContain('assets/icons');
    expect(manifest.files).not.toContain('assets/header-footer/footer_en.html');
  });

  test('homepage: footer logo and favicon load', async ({ page }) => {
    const failedAssets: string[] = [];
    page.on('response', response => {
      if (response.status() >= 400 && /favicon\.ico|bodleian-logo-low\.png/.test(response.url())) {
        failedAssets.push(response.url());
      }
    });
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });
    const footerLogo = page.locator('footer #bodleian-logo img[alt="Bodleian Libraries logo"]');
    await expect(footerLogo).toBeVisible({ timeout: RENDER_TIMEOUT_MS });
    await expect.poll(() => footerLogo.evaluate((image: HTMLImageElement) =>
      image.complete && image.naturalWidth > 0)).toBe(true);
    await expect(page.locator('link[rel="icon"][href*="custom/"]')).toHaveCount(1, {
      timeout: RENDER_TIMEOUT_MS
    });
    expect(failedAssets).toEqual([]);
  });

  test('mobile main menu uses the shared dialog shape', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });
    await page.locator('nde-main-menu button').first().click({ timeout: RENDER_TIMEOUT_MS });

    const surface = page.locator('.main-menu-mobile-dialog .mat-mdc-dialog-surface');
    await expect(surface).toBeVisible({ timeout: RENDER_TIMEOUT_MS });
    await expect(surface).toHaveCSS('border-radius', '3px');

    await page.evaluate(() => {
      document.body.style.setProperty('--solo-dialog-container-shape', '11px');
      document.documentElement.dir = 'rtl';
    });
    await expect(surface).toHaveCSS('border-radius', '11px');
  });

  test('nde-logo element exists', async ({ page }) => {
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });
    await expectExistsWithSlowRender(page, 'nde-logo');
  });

  test('nde-footer element exists', async ({ page }) => {
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });
    await expectExistsWithSlowRender(page, 'nde-footer');
  });

  test('solo-help element exists', async ({ page }) => {
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });
    await expectExistsWithSlowRender(page, 'solo-help');
  });

  test('custom-announcements-loader element exists', async ({ page }) => {
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });
    await expectExistsWithSlowRender(page, 'custom-announcements-loader');
  });
});
