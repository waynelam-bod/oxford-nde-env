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

  test('homepage: Oxford logos are rendered and load', async ({ page }) => {
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });

    const logos = page.locator('img.custom-nde-logo');
    await expect(logos).toHaveCount(2, { timeout: RENDER_TIMEOUT_MS });
    await expect(logos.nth(0)).toHaveAttribute('alt', 'SOLO logo');
    await expect(logos.nth(0)).toHaveAttribute(
      'src',
      /custom\/44OXF_INST-SOLO_NDE\/assets\/images\/logo-SOLO\.svg$/
    );
    await expect(logos.nth(1)).toHaveAttribute('alt', 'Bodleian Libraries logo');
    await expect(logos.nth(1)).toHaveAttribute(
      'src',
      /custom\/44OXF_INST-SOLO_NDE\/assets\/images\/logo-OXFORD-high\.svg$/
    );

    for (const logo of await logos.all()) {
      await expect.poll(() => logo.evaluate((image: HTMLImageElement) =>
        image.complete && image.naturalWidth > 0)).toBe(true);
    }
  });

  test('homepage: a custom background image is applied', async ({ page }) => {
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });

    const banner = page.locator('.top-bar-background-image');
    await expect(banner).toBeAttached({ timeout: RENDER_TIMEOUT_MS });
    await expect(banner).toHaveCSS(
      'background-image',
      /url\(["']?[^"')]*\/assets\/homepage\/homepage_[^/"')]+["']?\)/,
      { timeout: RENDER_TIMEOUT_MS }
    );
    await expect(banner).not.toHaveCSS('background-image', /search_background\.svg/);
  });

  test('nde-logo element exists', async ({ page }) => {
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });
    await expectExistsWithSlowRender(page, 'nde-logo');
  });

  test('nde-footer element exists', async ({ page }) => {
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });
    await expectExistsWithSlowRender(page, 'nde-footer');
  });

  test('homepage: footer renders links and opens live chat', async ({ page }) => {
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });

    const footer = page.locator('footer');
    await expect(footer).toBeVisible({ timeout: RENDER_TIMEOUT_MS });
    await expect(footer.locator('ul[role="list"] > li > a')).toHaveCount(4);
    await expect(footer.getByRole('link', { name: 'Accessibility' }))
      .toHaveAttribute('href', 'https://visit.bodleian.ox.ac.uk/accessibility');
    await expect(footer.getByRole('link', { name: 'Privacy' }))
      .toHaveAttribute('href', 'https://glam.web.ox.ac.uk/privacy-policy-solo');
    await expect(footer.getByRole('link', { name: 'Cookies' }))
      .toHaveAttribute('href', /solo-cookies\.html$/);

    const popupPromise = page.waitForEvent('popup');
    await footer.getByRole('link', { name: 'Live Chat' }).click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL(/eu\.libraryh3lp\.com\/chat\/bodleian-livechat/);
    await popup.close();
  });

  test('solo-help element exists', async ({ page }) => {
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });
    await expectExistsWithSlowRender(page, 'solo-help');
    await expect(page.locator('solo-help iframe.chat-frame')).toHaveCount(1);
    await expect(page.locator('solo-help iframe.chat-frame'))
      .toHaveAttribute('title', 'solo-live-chat');
    await expect(page.locator('solo-help iframe.chat-frame'))
      .toHaveAttribute('src', /eu\.libraryh3lp\.com\/chat\/bodleian-livechat/);
  });

  test('custom-announcements-loader element exists', async ({ page }) => {
    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });
    await expectExistsWithSlowRender(page, 'custom-announcements-loader');
    const announcements = page.locator('article#homepage-announcements');
    await expect(announcements).toBeAttached({
      timeout: RENDER_TIMEOUT_MS
    });
    await expect(announcements).toBeVisible({ timeout: RENDER_TIMEOUT_MS });
    await expect(announcements.locator('li[role="listitem"]')).not.toHaveCount(0);
  });
});
