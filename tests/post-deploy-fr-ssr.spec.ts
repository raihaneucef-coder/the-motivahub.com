// Post-deploy FR SSR + toggle sanity.
import { test, expect } from '@playwright/test';

const FR_PAGES = [
  '/fr/',
  '/fr/about/',
  '/fr/topics/',
  '/fr/tools/habit-stacker/',
  '/fr/tools/discipline-quiz/',
  '/fr/best/books/',
  '/fr/journal/atomic-habits-review/',
  '/fr/privacy/',
];

test.describe('FR SSR + toggle', () => {
  for (const path of FR_PAGES) {
    test(`FR page ${path} — SSR French + no console errors`, async ({ page }) => {
      const errors: string[] = [];
      // /api/geo est une fonction Vercel absente d'astro preview : simuler sa
      // réponse évite un 404 local sans masquer les erreurs JavaScript.
      await page.route('**/api/geo', (route) => route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ country: 'FR' }),
      }));
      page.on('pageerror', (e) => errors.push('pageerror: ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const htmlLang = await page.getAttribute('html', 'lang');
      expect(htmlLang).toBe('fr');

      // Nav link "Le Journal" is expected in SSR French after i18n-fr-ssr swap.
      const navJournal = page.locator('a[data-i18n="navJournal"]').first();
      // The desktop navigation is intentionally hidden on mobile; its SSR text
      // must still be present before the client-side language script runs.
      await expect(navJournal).toHaveText(/^(Le Journal|Journal)$/);

      // Le bandeau reste masqué au rendu initial pour ne pas devenir le LCP.
      const cookie = page.locator('#mh-consent-banner');
      await expect(cookie).toBeHidden();
      await page.keyboard.press('Tab');
      await expect(cookie).toBeVisible();
      const cookieTxt = (await cookie.textContent() || '').toLowerCase();
      expect(cookieTxt).toContain('cookies');
      expect(cookieTxt).not.toMatch(/^we use cookies to measure/);

      // No console/page errors.
      expect(errors, 'js errors on ' + path).toEqual([]);
    });

    test(`FR page ${path} — toggle EN restores English`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      // Wait for language toggle to be ready (client swap script).
      await page.waitForFunction(() => typeof (window as any).setLang === 'function');
      await (page as any).evaluate(() => (window as any).setLang('en', false));
      // After switching to English, "Le Journal" nav should become English again.
      const navJournal = page.locator('a[data-i18n="navJournal"]').first();
      await expect(navJournal).toHaveText(/^(Journal|The Journal)$/);
    });
  }
});
