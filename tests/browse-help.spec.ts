import { expect, test } from '@playwright/test';

const DEFAULT_BROWSE = '/nde/browse?vid=44OXF_INST:SOLO_NDE&lang=en';
const HARRY_BROWSE = '/nde/browse?browseQuery=harry&browseScope=author&offset=0&fn=BrowseSearch&vid=44OXF_INST:SOLO_NDE&lang=en';

test('browse guidance replaces the placeholder and follows searches and browser history', async ({ page }) => {
  test.setTimeout(120_000);
  const help = page.locator('nde-browse-search-container #browse-text');
  const placeholder = page.locator('nde-browse-search-container .title-icon-container');

  await page.goto(DEFAULT_BROWSE, { waitUntil: 'domcontentloaded' });
  await expect(help).toBeVisible({ timeout: 60_000 });
  await expect(help).toHaveCount(1);
  await expect(placeholder).toHaveCount(0);
  await expect(help.getByRole('heading', { name: 'Browsing tips' })).toBeVisible();
  await expect(help).toContainText('Shakespeare, William');
  await expect(help).toContainText('The browse lists cover the holdings of the majority of Libraries within the University of Oxford.');
  await expect(help).toContainText('University of Oxford or e.g. Great Britain. Army.');
  await expect(help).toContainText('Lord of the Rings rather than The Lord of the Rings');
  await expect(help).toContainText('LCSH - Library of Congress Subject Headings');
  await expect(help).toContainText('FAST - Faceted Application of Subject Terminology');
  await expect(help).toContainText('MESH - US National Library of Medicine, Medical Subject Headings');
  await expect(help).toContainText('motion picture instead of film');
  await expect(help).toContainText('one good item');
  await expect(help).toContainText('alternative entries or subheadings');
  await expect(help.getByRole('link', { name: "Learn more about SOLO's coverage." }))
    .toHaveAttribute('href', 'https://libguides.bodleian.ox.ac.uk/solo#coverage');
  await expect(help.getByRole('link', { name: 'Databases A-Z', exact: true }))
    .toHaveAttribute('href', 'https://libguides.bodleian.ox.ac.uk/az.php');
  await expect(help.getByRole('link', { name: 'Oxford Research Archive (ORA)', exact: true }))
    .toHaveAttribute('href', 'https://ora.ox.ac.uk/');
  await expect(help.getByRole('link', { name: 'Learn more about subject searching in SOLO.' }))
    .toHaveAttribute('href', 'https://libguides.bodleian.ox.ac.uk/solo/search#Tips');

  // Submit through the host to exercise its NgRX lifecycle without reloading the page.
  await page.getByRole('textbox', { name: 'Enter term', exact: true }).fill('harry');
  await page.getByRole('textbox', { name: 'Enter term', exact: true }).press('Enter');
  await expect(page).toHaveURL(/browseQuery=harry/, { timeout: 60_000 });
  await expect(page).toHaveURL(/browseScope=author/);
  await expect(help).toHaveCount(0);
  await expect(page.locator('nde-browse-search-result').first()).toBeVisible({ timeout: 60_000 });
  await page.goBack();
  await expect(page).not.toHaveURL(/browseQuery=/);
  await expect(help).toBeVisible({ timeout: 60_000 });
  await expect(help).toHaveCount(1);
  await expect(placeholder).toHaveCount(0);

  await page.goForward();
  await expect(page).toHaveURL(/browseQuery=harry/);
  await expect(page.locator('nde-browse-search-result').first()).toBeVisible({ timeout: 60_000 });
  await expect(help).toHaveCount(0);
  await page.goBack();
  await expect(page).not.toHaveURL(/browseQuery=/);
  await expect(help).toBeVisible({ timeout: 60_000 });
  await expect(help).toHaveCount(1);
  await expect(placeholder).toHaveCount(0);

  // Also cover direct entry to the exact acceptance query URL.
  await page.goto(HARRY_BROWSE, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('nde-browse-search-result').first()).toBeVisible({ timeout: 60_000 });
  await expect(help).toHaveCount(0);
  await page.goto(DEFAULT_BROWSE, { waitUntil: 'domcontentloaded' });
  await expect(help).toBeVisible({ timeout: 60_000 });
  await expect(placeholder).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(help).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
