// The same page in the other two engines.

import { expect, reach, section, test } from './site';

test('looks and works the same', async ({ page }) => {
  await page.goto('./');
  const hero = section(page, 'When it fails, know who to call.');
  const choice = await reach(hero.getByLabel('What fails'));
  await page.waitForTimeout(2600);
  const fill = (id: string, part: number) =>
    hero
      .locator(`[data-id="${id}"] path`)
      .nth(part)
      .evaluate((path) => getComputedStyle(path).fill);
  // The top of an affected building, and its left side, which is mixed from two colours.
  expect(await fill('pla load-balancer', 2)).toBe('rgb(255, 233, 107)');
  expect(await fill('pla load-balancer', 0)).not.toMatch(/^(none|rgb\(0, 0, 0\))$/);
  await choice.selectOption('search-index');
  await expect(hero.getByText('567 assets in 3 teams are affected')).toBeVisible();
  await expect.poll(() => fill('pla load-balancer', 2)).toBe('rgb(228, 223, 255)');

  const owners = page.locator('section.nobody');
  for (const name of ['legacy-report-vm', 'legacy-fraud-vm', 'legacy-batch-vm']) {
    await (await reach(owners.getByRole('button', { name: `Assign ${name}` }))).click();
  }
  await expect.poll(() => owners.evaluate((node) => getComputedStyle(node).backgroundColor)).toBe('rgb(75, 47, 227)');
});
