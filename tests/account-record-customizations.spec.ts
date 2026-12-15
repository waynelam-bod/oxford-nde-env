import { expect, Page, test } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });

const LIBGUIDES_URL = '/nde/fulldisplay?' + new URLSearchParams({
  query: '991025213928007026', tab: 'Everything', search_scope: 'MyInst_and_CI', lang: 'en',
  vid: '44OXF_INST:SOLO_NDE', docid: 'alma991025213928007026', adaptor: 'Local Search Engine',
  context: 'L', isFrbr: 'false', isHighlightedRecord: 'false', state: ''
});
const BOUND_URL = '/nde/fulldisplay?' + new URLSearchParams({
  query: '990133435610107026', tab: 'Everything', search_scope: 'MyInst_and_CI', lang: 'en',
  vid: '44OXF_INST:SOLO_NDE', docid: 'alma990133435610107026', adaptor: 'Local Search Engine',
  context: 'L', isFrbr: 'false', isHighlightedRecord: 'false', state: ''
});
const GOOGLE_URL = '/nde/fulldisplay?' + new URLSearchParams({
  query: '991027151884407026', tab: 'Everything', search_scope: 'MyInst_and_CI', lang: 'en',
  vid: '44OXF_INST:SOLO_NDE', docid: 'alma991027151884407026', adaptor: 'Local Search Engine',
  context: 'L', isFrbr: 'false', isHighlightedRecord: 'false', state: ''
});

async function signInAsTestUser(page: Page): Promise<void> {
  await page.goto('/nde/home?vid=44OXF_INST:SOLO_NDE&lang=en', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Open user actions menu button' }).click();
  await page.locator('button').filter({ hasText: /^\s*Sign in\s*$/i }).click();
  await page.getByRole('button', { name: /^Other users/ }).click();
  await page.locator('#username').fill(process.env.TEST_USERNAME!);
  await page.locator('#password').fill(process.env.TEST_PASSWORD!);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.locator('#password').waitFor({ state: 'detached', timeout: 60_000 });
}

test.afterEach(async ({ page }) => {
  if (!page.isClosed()) await page.goto('about:blank');
});

test('hides pickup information for Scan & Deliver on account overview and requests', async ({ page }) => {
  test.skip(!process.env.TEST_USERNAME || !process.env.TEST_PASSWORD, 'Requires .env test login');
  test.setTimeout(150_000);
  page.setDefaultTimeout(60_000);
  await signInAsTestUser(page);

  await page.goto('/nde/account/overview?vid=44OXF_INST:SOLO_NDE&lang=en', { waitUntil: 'domcontentloaded' });
  const overviewRequest = page.locator('nde-requests-overview li').filter({ hasText: /Scan\s*&\s*Deliver/i });
  await expect(overviewRequest).toHaveCount(1);
  await expect(overviewRequest).not.toContainText(/Pick\s*up\s*:/i);
  const overviewHold = page.locator('nde-requests-overview li').filter({ hasText: 'Harry Potter. Years 1-3' });
  await expect(overviewHold).toContainText('Weston Library Level 1');

  await page.goto('/nde/account/requests?vid=44OXF_INST:SOLO_NDE&lang=en', { waitUntil: 'domcontentloaded' });
  const request = page.locator('nde-request-item').filter({ hasText: /Scan\s*&\s*Deliver/i });
  await expect(request).toHaveCount(1);
  await expect(request).not.toContainText(/Pick\s*up\s*:/i);
  const hold = page.locator('nde-request-item').filter({ hasText: 'Harry Potter. Years 1-3' });
  await expect(hold).toBeVisible();
  await expect(hold).toContainText('Weston Library Level 1');
});

test('adds the payment information message after fines results', async ({ page }) => {
  test.skip(!process.env.TEST_USERNAME || !process.env.TEST_PASSWORD, 'Requires .env test login');
  test.setTimeout(150_000);
  page.setDefaultTimeout(60_000);
  await signInAsTestUser(page);
  await page.goto('/nde/account/fines?vid=44OXF_INST:SOLO_NDE&lang=en', { waitUntil: 'domcontentloaded' });

  const notice = page.locator('nde-fines nde-account-section-results + .solo-fines-payment-message');
  await expect(notice).toBeVisible();
  await expect(notice).toHaveAttribute('role', 'note');
  await expect(notice).toContainText('If you have a fine or lost book charge from one of the Bodleian Libraries please refer to your emailed invoice for how to pay this.');
  await expect(notice).toContainText('If you owe money to your college library or other library please contact them for how to pay.');
  await expect(notice.locator('.solo-fines-payment-icon')).toBeVisible();
});

test('adds the validated LibGuides EDelivery link to the availability cards', async ({ page }) => {
  await page.goto(LIBGUIDES_URL, { waitUntil: 'domcontentloaded' });
  const link = page.getByRole('link', {
    name: /Online access from a device outside the university network or via eduroam/
  });
  await expect(link).toHaveAttribute('href', 'https://plus.lexis.com/uk/xhome?federationidp=RXVSX459307', {
    timeout: 15_000
  });
});

test('reads the LibGuides record from the host store through shared state', async ({ page }) => {
  await page.goto(LIBGUIDES_URL, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('solo-help')).toBeAttached({ timeout: 30_000 });
  const recordType = await page.evaluate(async () => {
    const injector = (document.querySelector('nde-footer') as any)?.ngElementStrategy?.injector;
    const service = [...injector.records.entries()].find(([token]) => token?.name === 'RecordTypeService')?.[1].value;
    if (!service) throw new Error('RecordTypeService is unavailable');
    return new Promise<string | null>(resolve => {
      service.getRecordTypeById('alma991025213928007026').subscribe((result: any) => resolve(result?.recordType ?? null));
    });
  });
  expect(recordType).toBe('LIBGUIDES');
});

test('hides the Available status for BOUND locations', async ({ page }) => {
  await page.goto(BOUND_URL, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.getit-location-available, .getit-location-maybe')).toHaveCount(2);
  const libraryTitles = page.locator('.getit-library-title');
  const infoButtons = libraryTitles.locator('.library-info-button');
  await expect(libraryTitles).toHaveCount(3);
  await expect(infoButtons).toHaveCount(3);
  await expect(infoButtons.first()).toHaveAttribute('aria-label', 'Open Exeter College Library website');
  await expect(infoButtons.nth(1)).toHaveAttribute('title', 'Visit Weston Library');

  const boundAvailability = await page.evaluate(() => {
    const injector = document.querySelector('nde-footer')?.ngElementStrategy?.injector;
    const service = [...injector.records.entries()].find(([token]) => token?.name === 'PrintDeliverService')?.[1].value;
    let state: any;
    const subscription = service.store.subscribe((value: any) => { state = value; });
    subscription.unsubscribe();
    const selectedId = state['full-display']?.selectedRecordId;
    const holdings = state.Delivery?.entities?.[selectedId]?.delivery?.holding ?? [];
    return holdings.find((holding: any) => holding.subLocationCode === 'BOUND')?.availabilityStatus;
  });
  expect(boundAvailability).toBe('unavailable');
});

test('removes Google Resources holdings from the full display', async ({ page }) => {
  await page.goto(GOOGLE_URL, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Google Resources', { exact: false })).toHaveCount(0);
});

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
