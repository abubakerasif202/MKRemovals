import { expect, test } from '@playwright/test';

test('header and footer wordmarks load responsive assets without changing layout', async ({ page, request }) => {
  await page.goto('/quote');
  const header = page.locator('.header-brand img');
  const footer = page.locator('footer img[alt="MRK Removals Adelaide"]');

  for (const width of [192, 384, 576]) {
    const response = await request.get(`/assets/brand/mrk-logo-horizontal-${width}.webp`);
    expect(response.ok()).toBeTruthy();
    expect(response.headers()['content-type']).toContain('image/webp');
  }

  await footer.scrollIntoViewIfNeeded();
  for (const wordmark of [header, footer]) {
    await expect(wordmark).toHaveAttribute('alt', 'MRK Removals Adelaide');
    await expect(wordmark).toHaveAttribute('width', '720');
    await expect(wordmark).toHaveAttribute('height', '251');
    await expect.poll(() =>
      wordmark.evaluate((image: HTMLImageElement) =>
        image.complete && image.naturalWidth > 0 ? image.currentSrc : '',
      ),
    ).toMatch(/\/mrk-logo-horizontal-(192|384|576)\.webp$/);
  }
});
