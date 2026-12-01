import { test, expect, type Locator } from '@playwright/test';

// These tests check the current full-screen menu and editorial typography
// contracts. Relative paths keep local runs on PLAYWRIGHT_BASE_URL instead of
// silently hitting production.

const lineHeightRatio = (locator: Locator) =>
  locator.evaluate((el) => {
    const cs = getComputedStyle(el);
    return parseFloat(cs.lineHeight) / parseFloat(cs.fontSize);
  });

const expectFounderTypography = async (locator: Locator) => {
  await expect(locator).toHaveCSS('font-family', /Fraunces|serif/);
  await expect(locator).toHaveCSS('font-size', '17px');
  expect(await lineHeightRatio(locator)).toBeCloseTo(1.7, 1);
};

// The overlay is a full-screen panel parked off-screen with
// `transform: translateY(-100%)`; it keeps a non-empty box while closed, so
// Playwright's visibility check is not the right predicate. Geometry is.
const overlayTop = (locator: Locator) =>
  locator.evaluate((el) => el.getBoundingClientRect().top);

test.describe('Verify recent fixes', () => {
  test('menu control is visible and the overlay starts closed', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await page.waitForTimeout(1000);

    await expect(page.locator('#menu-btn')).toBeVisible();
    await expect(async () => {
      expect(await overlayTop(page.locator('#overlay-menu'))).toBeLessThan(0);
    }).toPass();
  });

  test('the overlay opens with the full navigation and closes again', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await page.waitForTimeout(1000);

    await page.locator('#menu-btn').click();
    await expect(async () => {
      expect(await overlayTop(page.locator('#overlay-menu'))).toBeGreaterThanOrEqual(0);
    }).toPass();
    await expect(page.locator('#overlay-menu')).toHaveClass(/\bopen\b/);

    const links = page.locator('#overlay-menu .overlay-nav a');
    await expect(links).toHaveCount(13);
    expect(await links.evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href')))).toEqual([
      '/journal/',
      '/journal/',
      '/topics/',
      '/quotes/',
      '/guides/',
      '/books/',
      '/podcast/',
      '/tools/',
      '/30-days-discipline/',
      '/tools/discipline-quiz/',
      '/about/',
      '/author/youssef-raihane/',
      '/#newsletter',
    ]);

    await page.locator('#menu-close').click();
    await expect(async () => {
      expect(await overlayTop(page.locator('#overlay-menu'))).toBeLessThan(0);
    }).toPass();
    await expect(page.locator('#overlay-menu')).not.toHaveClass(/\bopen\b/);
  });

  test('no horizontal scroll at phone width', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/', { waitUntil: 'load' });
    await page.waitForTimeout(1000);

    const widths = await page.evaluate(() => {
      const de = document.documentElement;
      return { scroll: de.scrollWidth, client: de.clientWidth };
    });
    expect(widths.scroll).toBeLessThanOrEqual(widths.client);
  });

  test('contact page mailto link is clickable', async ({ page }) => {
    for (const path of ['/contact/', '/fr/contact/']) {
      await page.goto(path, { waitUntil: 'load' });

      const mailtoLink = page.locator('a[href="mailto:contact@the-motivahub.com"]');
      await expect(mailtoLink).toBeVisible();
      await expect(mailtoLink).toHaveAttribute('href', 'mailto:contact@the-motivahub.com');
    }
  });

  test('author page typography matches founder style', async ({ page }) => {
    for (const path of ['/author/youssef-raihane/', '/fr/author/youssef-raihane/']) {
      await page.goto(path, { waitUntil: 'load' });

      const bioParagraph = page.locator('.au-story-inner > p:not(.au-section-kicker)').first();
      await expectFounderTypography(bioParagraph);
    }
  });

  test('contact page typography matches founder style', async ({ page }) => {
    for (const path of ['/contact/', '/fr/contact/']) {
      await page.goto(path, { waitUntil: 'load' });

      // First paragraph with real body copy, not a kicker or a meta line
      const contentParagraph = page.locator('.article-body .container > p').filter({ hasText: /.{60,}/ }).first();
      await expectFounderTypography(contentParagraph);
    }
  });
});
