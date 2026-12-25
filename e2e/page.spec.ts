// The page as a whole. These tests run on a laptop and on a phone.

import AxeBuilder from '@axe-core/playwright';
import { expect, scrollThrough, test } from './site';

test('says what petak is, also to machines', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveTitle('petak, a map of your infrastructure that knows who to call');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('When it fails, know who to call.');
  const meta = (name: string) => page.locator(`meta[name="${name}"], meta[property="${name}"]`);
  await expect(meta('description')).toHaveAttribute('content', /self-hosted map of your infrastructure/);
  await expect(meta('og:image')).toHaveAttribute('content', 'https://tuanonta.github.io/petak-site/petak.png');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://tuanonta.github.io/petak-site/');
});

test('has no mistakes that keep anybody out', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await scrollThrough(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(' ')).join(', ')}`)).toEqual(
    [],
  );
});

for (const width of [320, 360, 414, 600, 768, 1024, 1100, 1280, 1920, 2560]) {
  test(`fits into ${width} pixels`, async ({ page, isMobile }) => {
    test.skip(isMobile && width > 768, 'no phone is that wide');
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    await scrollThrough(page);
    const wide = await page.evaluate(() => {
      const room = document.documentElement.clientWidth;
      // Whatever a section cuts off on purpose does not make the page wider.
      const clipped = (node: Element) => Boolean(node.closest('.hero figure, svg, pre, .unseen, option, thead'));
      return [...document.querySelectorAll('main *, header *, footer *')]
        .filter((node) => !clipped(node) && node.getBoundingClientRect().right > room + 1)
        .map((node) => `${node.tagName} ${node.className} ${Math.round(node.getBoundingClientRect().right)}`);
    });
    expect(wide).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('may not ask any other site for anything', async ({ browser, baseURL }) => {
  // A page of its own, because here the console has to complain.
  const page = await browser.newPage(baseURL ? { baseURL } : {});
  await page.goto('./');
  const answer = await page.evaluate(() =>
    fetch('https://example.com').then(
      () => 'let through',
      () => 'refused',
    ),
  );
  expect(answer).toBe('refused');
  await page.close();
});

test('an address without a page says so', async ({ page }) => {
  const reply = await page.request.get('nothing/here');
  expect(reply.status()).toBe(404);
  await page.goto('404.html');
  await expect(page.getByRole('heading', { name: 'Nothing stands here' })).toBeVisible();
  await page.getByRole('link', { name: 'Go to the first page' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('When it fails, know who to call.');
});

test('every link leads somewhere', async ({ page }) => {
  await page.goto('./');
  const links = await page
    .getByRole('link')
    .evaluateAll((all) => all.map((link) => (link as HTMLAnchorElement).getAttribute('href') ?? ''));
  for (const link of links.filter((one) => one.startsWith('#'))) {
    await expect(page.locator(link), link).toHaveCount(1);
  }
  for (const link of links.filter((one) => !one.startsWith('#'))) expect(link).toMatch(/^https:\/\//);
});

test('says everything without scripts', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, ...(baseURL ? { baseURL } : {}) });
  const page = await context.newPage();
  await page.goto('./');
  await expect(page.getByText('630 assets in 4 teams are affected')).toBeVisible();
  await expect(page.getByText('payment started calling legacy-fraud-vm').first()).toBeVisible();
  await expect(page.getByText('just seed demo')).toBeVisible();
  await context.close();
});
