import { expect, test } from '@playwright/test';
import { compile } from 'sass';

const accountCss = compile('src/style/layout/_account.scss').css;

function contrastRatio(foreground: string, background: string): number {
  const luminance = (color: string): number => {
    const channels = color.match(/\d+(?:\.\d+)?/g)?.slice(0, 3);
    if (!channels || channels.length !== 3) {
      throw new Error(`Unable to parse computed color: ${color}`);
    }

    const [red, green, blue] = channels.map(Number).map(channel => {
      const normalized = channel / 255;
      return normalized <= 0.04045
        ? normalized / 12.92
        : ((normalized + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const foregroundLuminance = luminance(foreground);
  const backgroundLuminance = luminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

test('login methods retain distinct icons and fit narrow screens', async ({ page }) => {
  await page.setContent(`
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; }
      .authentication-method-btn { margin: 12px 0; }
      .width-100 { width: 100%; }
      ${accountCss}
    </style>
    <div class="custom-nde-theme">
      <nde-login-form-content>
        <div class="login-form">
          <h1 class="login-header">Login using:</h1>
          <div class="authentication-method-wrapper">
            <div class="authentication-method-btn">
              <button class="mat-mdc-button width-100" data-qa="ALMA" aria-label="Other users">
                <span class="mdc-button__label"><span class="text-uppercase">Other users</span></span>
              </button>
            </div>
            <div class="authentication-method-btn">
              <button class="mat-mdc-button width-100" data-qa="SAML" aria-label="Other Bodleian Card Holders">
                <span class="mdc-button__label"><span class="text-uppercase">Other Bodleian Card Holders</span></span>
              </button>
            </div>
            <div class="authentication-method-btn">
              <button class="mat-mdc-button width-100" data-qa="SAML" aria-label="University of Oxford Students &amp; Staff">
                <span class="mdc-button__label"><span class="text-uppercase">University of Oxford Students &amp; Staff</span></span>
              </button>
            </div>
            <div class="authentication-method-btn">
              <button class="mat-mdc-button width-100" data-qa="SAML" aria-label="Other Bodleian Card Holder (Dev)">
                <span class="mdc-button__label"><span class="text-uppercase">Other Bodleian Card Holder (Dev)</span></span>
              </button>
            </div>
          </div>
          <button class="mat-mdc-button cancel-dialog-btn">Cancel</button>
        </div>
      </nde-login-form-content>
    </div>
  `);

  const methods = page.locator('.authentication-method-btn button');
  const icons = await methods.evaluateAll(buttons =>
    buttons.map(button => getComputedStyle(button, '::before').maskImage)
  );
  expect(new Set(icons).size).toBe(3);
  expect(icons[1]).toBe(icons[3]);
  expect(icons.every(icon => icon !== 'none')).toBe(true);

  for (const width of [320, 375, 600]) {
    await page.setViewportSize({ width, height: 900 });
    for (const button of await methods.all()) {
      const bounds = await button.evaluate(element => {
        const label = element.querySelector('.mdc-button__label')!;
        return {
          button: element.getBoundingClientRect().toJSON(),
          label: label.getBoundingClientRect().toJSON(),
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth
        };
      });
      expect(bounds.button.right).toBeLessThanOrEqual(width);
      expect(bounds.label.right).toBeLessThanOrEqual(bounds.button.right);
      expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth);
    }
  }

  await methods.first().focus();
  await expect(methods.first()).toHaveCSS('outline-style', 'solid');
  const focusColors = await methods.first().evaluate(button => {
    const loginForm = button.closest('.login-form');
    if (!loginForm) {
      throw new Error('Login method button is not inside the login form');
    }

    return {
      foreground: getComputedStyle(button).outlineColor,
      background: getComputedStyle(loginForm).backgroundColor
    };
  });
  expect(contrastRatio(focusColors.foreground, focusColors.background)).toBeGreaterThanOrEqual(3);
  await expect(page.locator('.cancel-dialog-btn')).toHaveCSS('color', 'rgb(0, 33, 71)');
});
