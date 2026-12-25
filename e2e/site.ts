// What all tests share.

import { test as base, expect, type Locator, type Page } from '@playwright/test';

export { expect };

/** Fails a test when the page breaks, or when it asks any other site for something. */
const watch = (page: Page, wrong: string[]) => {
  page.on('pageerror', (error) => wrong.push(`the page broke: ${error.message}`));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) wrong.push(`the console says: ${message.text()}`);
  });
  page.on('request', (request) => {
    const { protocol, hostname, host } = new URL(request.url());
    if (protocol !== 'data:' && hostname !== '127.0.0.1') wrong.push(`a request to ${host}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) wrong.push(`${response.status()} for ${response.url()}`);
  });
};

export const test = base.extend<{ sound: undefined }>({
  sound: [
    async ({ page }, use) => {
      const wrong: string[] = [];
      watch(page, wrong);
      await use(undefined);
      expect(wrong).toEqual([]);
    },
    { auto: true },
  ],
});

/** Goes to a part of the page, and waits until it answers to a hand. */
export const reach = async (part: Locator): Promise<Locator> => {
  await part.evaluate((node) => node.scrollIntoView({ behavior: 'instant', block: 'center' }));
  // Astro takes this attribute away as soon as the part works.
  await expect(part.page().locator('astro-island[ssr]').and(part.locator('xpath=ancestor::astro-island'))).toHaveCount(
    0,
  );
  return part;
};

/** The section with this heading. */
export const section = (page: Page, name: string | RegExp): Locator => page.getByRole('region', { name });

/** Walks down the whole page, so that every part of it wakes up. */
export const scrollThrough = async (page: Page): Promise<void> => {
  await page.evaluate(async () => {
    const wait = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 16)));
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.7) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await wait();
    }
  });
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
};
