import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { compile } from 'sass';

const logoData = readFileSync('src/assets/images/bodleian-logo-low.png').toString('base64');
const footerHtml = readFileSync('src/app/oxford/footer/footer.component.html', 'utf8')
  .replace('[src]="logoSrc"', `src="data:image/png;base64,${logoData}"`);
const footerCss = compile('src/style/layout/_footer.scss', {
  silenceDeprecations: ['mixed-decls']
}).css;

test('footer links and logo fit on extra-small screens', async ({ page }) => {
  await page.setContent(`
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; }
      .display-flex, .flex-row, .flex-column { display: flex; }
      .flex-column { flex-direction: column; }
      .flex-layout-center-center { align-items: center; justify-content: center; }
      .flex-layout-space-between { justify-content: space-between; }
      .width-100 { width: 100%; }
      ${footerCss}
    </style>
    <nde-footer>${footerHtml}</nde-footer>
  `);

  const links = page.locator('footer ul li[role="listitem"]');
  const logo = page.locator('#bodleian-logo');

  for (const width of [320, 375, 599]) {
    await page.setViewportSize({ width, height: 900 });
    const boxes = await links.evaluateAll(items => items.map(item => {
      const rect = item.getBoundingClientRect();
      const link = item.querySelector('a')!.getBoundingClientRect();
      return {
        x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom,
        linkRight: link.right, scrollWidth: item.querySelector('a')!.scrollWidth,
        clientWidth: item.querySelector('a')!.clientWidth
      };
    }));
    expect(boxes).toHaveLength(4);
    expect(boxes[0].y).toBe(boxes[1].y);
    expect(boxes[2].y).toBe(boxes[3].y);
    expect(boxes[2].y).toBeGreaterThan(boxes[0].y);
    expect(boxes[0].x).toBeLessThan(boxes[1].x);
    for (const box of boxes) {
      expect(box.linkRight).toBeLessThanOrEqual(box.right);
      expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
      expect(box.right).toBeLessThanOrEqual(width);
    }
    const logoBox = await logo.boundingBox();
    expect(logoBox).not.toBeNull();
    expect(logoBox!.y).toBeGreaterThanOrEqual(boxes[3].bottom);
    await expect(page.locator('#bodleian-logo img')).toHaveCSS('width', '180px');
    await expect(page.locator('footer ul li:nth-child(even)')).toHaveCount(3);
    for (const separator of await page.locator('footer ul li:nth-child(even)').all()) {
      await expect(separator).toBeHidden();
    }
  }

  await page.setViewportSize({ width: 600, height: 900 });
  await expect(page.locator('.footer-content')).toHaveCSS('flex-direction', 'row');
  await expect(page.locator('footer ul li:nth-child(2)')).toBeVisible();
});
