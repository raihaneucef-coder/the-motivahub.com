import { test, expect } from '@playwright/test';

test.describe('Visual layout verification', () => {
  test('about page layout check', async ({ page }, testInfo) => {
    await page.goto('/about/');
    await page.evaluate(() => document.fonts.ready);

    // Le visuel principal et le texte éditorial doivent rester dans le viewport.
    const authorPhoto = page.locator('.ab-hero-media img').first();
    const bodyText = page.locator('.ab-why-inner').first();
    await expect(authorPhoto).toBeVisible();
    await expect(bodyText).toBeVisible();

    const photoBox = await authorPhoto.boundingBox();
    const bodyBox = await bodyText.boundingBox();
    expect(photoBox).not.toBeNull();
    expect(bodyBox).not.toBeNull();
    expect(photoBox!.width).toBeGreaterThan(0);
    expect(bodyBox!.width).toBeGreaterThan(0);
    expect(photoBox!.x).toBeGreaterThanOrEqual(0);
    expect(photoBox!.x + photoBox!.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);

    await page.screenshot({ path: testInfo.outputPath('about-layout-debug.png'), fullPage: true });
  });

  test('books page layout check', async ({ page }, testInfo) => {
    await page.goto('/books/');
    await page.evaluate(() => document.fonts.ready);

    // Les cartes mises en avant utilisent la structure éditoriale bk-card.
    const bookCard = page.locator('.bk-card').first();
    const bookTitle = bookCard.locator('.bk-card-title').first();
    const bookAuthor = bookCard.locator('.bk-card-author').first();
    await expect(bookCard).toBeVisible();
    await expect(bookTitle).toBeVisible();
    await expect(bookAuthor).toBeVisible();

    const cardBox = await bookCard.boundingBox();
    const titleBox = await bookTitle.boundingBox();
    const bodyBox = await bookAuthor.boundingBox();
    expect(cardBox).not.toBeNull();
    expect(titleBox).not.toBeNull();
    expect(bodyBox).not.toBeNull();
    expect(cardBox!.width).toBeGreaterThan(0);
    expect(titleBox!.width).toBeGreaterThan(0);
    expect(bodyBox!.width).toBeGreaterThan(0);
    expect(titleBox!.y).toBeGreaterThanOrEqual(cardBox!.y);
    expect(bodyBox!.y).toBeGreaterThanOrEqual(titleBox!.y);
    expect(cardBox!.x + cardBox!.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);

    await page.screenshot({ path: testInfo.outputPath('books-layout-debug.png'), fullPage: true });
  });

  test('journal page layout check', async ({ page }, testInfo) => {
    await page.goto('/journal/');
    await page.evaluate(() => document.fonts.ready);

    // La première carte du journal doit conserver une image dimensionnée.
    const articleCard = page.locator('.card').first();
    const articleImg = articleCard.locator('.card-img').first();
    await expect(articleCard).toBeVisible();
    await expect(articleImg).toBeVisible();

    const cardBox = await articleCard.boundingBox();
    const imgBox = await articleImg.boundingBox();
    expect(cardBox).not.toBeNull();
    expect(imgBox).not.toBeNull();
    expect(cardBox!.width).toBeGreaterThan(0);
    expect(imgBox!.width).toBeGreaterThan(0);
    expect(imgBox!.height).toBeGreaterThan(0);
    expect(imgBox!.x).toBeGreaterThanOrEqual(cardBox!.x - 1);
    expect(imgBox!.x + imgBox!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width + 1);

    await page.screenshot({ path: testInfo.outputPath('journal-layout-debug.png'), fullPage: true });
  });
});
