// What is different on a phone.

import { expect, reach, scrollThrough, section, test } from './site';

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test('a finger lets a building fail', async ({ page }) => {
  const hero = section(page, 'When it fails, know who to call.');
  const choice = await reach(hero.getByLabel('What fails'));
  await hero.locator('[data-id="dat database"]').tap();
  await expect(choice).toHaveValue('pg-transactions');
  await expect(hero.getByText('783 assets in 6 teams are affected')).toBeVisible();
});

test('the maps are drawn for a narrow screen', async ({ page }) => {
  const team = section(page, 'Yellow is affected');
  await reach(team.locator('figure'));
  await expect(team.locator('svg [data-id]')).toHaveCount(6);
  await team.getByRole('button', { name: /^pg-transactions,/ }).tap();
  await expect(team.getByRole('heading', { name: 'pg-transactions is holding up 783 assets' })).toBeVisible();
  const evidence = section(page, 'Every line has a reason');
  await reach(evidence.locator('figure'));
  await expect(evidence.locator('svg [data-id]')).toHaveCount(10);
});

test('labels on the maps can be read', async ({ page }) => {
  for (const name of ['Yellow is affected', 'Every line has a reason', 'Tell them before you take it down']) {
    const part = section(page, name);
    await reach(part.locator('figure'));
    const sizes = await part
      .locator('figure > [data-id]')
      .evaluateAll((all) =>
        all.filter((one) => one.checkVisibility()).map((one) => Number.parseFloat(getComputedStyle(one).fontSize)),
      );
    expect(sizes.length).toBeGreaterThan(4);
    expect(Math.min(...sizes), name).toBeGreaterThanOrEqual(12);
  }
});

test('nothing jumps while the page wakes up', async ({ page }) => {
  await page.evaluate(() => {
    const w = window as unknown as { shift: number };
    w.shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) w.shift += (entry as unknown as { value: number }).value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  // Nobody scrolls faster than this after opening a page.
  await page.waitForTimeout(600);
  await scrollThrough(page);
  expect(await page.evaluate(() => (window as unknown as { shift: number }).shift)).toBeLessThan(0.05);
});
