// Everything that somebody can do on the page.

import { expect, reach, section, test } from './site';

/** Windows ends the lines on its clipboard in its own way. */
const pasted = async (page: import('@playwright/test').Page) =>
  (await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r', '');

test.beforeEach(async ({ page }) => {
  await page.goto('./');
});

test.describe('the city at the top', () => {
  test('shows who is affected by whatever is chosen', async ({ page }) => {
    const hero = section(page, 'When it fails, know who to call.');
    const choice = await reach(hero.getByLabel('What fails'));
    await expect(choice).toHaveValue('legacy-fraud-vm');
    await choice.selectOption('pg-transactions');
    await expect(hero.getByText('783 assets in 6 teams are affected')).toBeVisible();
    await expect(hero.locator('[data-id="dat database"]')).toHaveAttribute('data-state', 'failed');
    await expect(hero.locator('[data-id="par workload"]')).toHaveAttribute('data-state', 'affected');
    await expect(hero.locator('[data-id="sea workload"]')).toHaveAttribute('data-state', 'normal');
    await expect(hero.getByText('Partner 82 of 123')).toBeVisible();
  });

  test('lets any building fail', async ({ page }) => {
    const hero = section(page, 'When it fails, know who to call.');
    const choice = await reach(hero.getByLabel('What fails'));
    await hero.locator('[data-id="sea database"]').click();
    await expect(choice).toHaveValue('search-index');
    await expect(
      hero.getByText('567 assets in 3 teams are affected. Call Search, Merchant, and Mobile.'),
    ).toBeVisible();
    await hero.locator('[data-id="pla load-balancer"]').click();
    await expect(hero.getByText('nothing else is affected.')).toBeVisible();
  });

  test('remembers a choice that was faster than its script', async ({ page }) => {
    let go = () => {};
    const wait = new Promise<void>((done) => {
      go = done;
    });
    await page.route('**/_astro/City*.js', async (route) => {
      await wait;
      await route.continue();
    });
    await page.goto('./', { waitUntil: 'commit' });
    const hero = section(page, 'When it fails, know who to call.');
    await hero.getByLabel('What fails').selectOption('search-index');
    await expect(hero.getByText('630 assets')).toBeVisible();
    go();
    await expect(hero.getByText('567 assets in 3 teams are affected')).toBeVisible();
    await expect(hero.getByLabel('What fails')).toHaveValue('search-index');
  });

  test('says what a building is before it fails', async ({ page }) => {
    const hero = section(page, 'When it fails, know who to call.');
    await reach(hero.getByLabel('What fails'));
    await page.waitForTimeout(2500);
    await hero.locator('[data-id="dat queue"]').hover();
    await expect(hero.locator('figure').getByText('kafka-events')).toBeVisible();
  });

  for (const [width, height] of [
    [1180, 820],
    [1280, 720],
    [1440, 900],
  ] as const) {
    test(`never covers a label with its answer on ${width} x ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const hero = section(page, 'When it fails, know who to call.');
      const choice = await reach(hero.getByLabel('What fails'));
      const covered = await choice.evaluate(async (select: HTMLSelectElement) => {
        const found: string[] = [];
        const sentence = document.createRange();
        sentence.selectNodeContents(select.closest('p') as Element);
        for (const { value } of select.options) {
          select.value = value;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          await new Promise((done) => setTimeout(done, 12));
          const lines = [...sentence.getClientRects()];
          for (const label of document.querySelectorAll('.hero figure > [data-id], .hero .actions')) {
            const box = label.getBoundingClientRect();
            const isHit = lines.some(
              (line) =>
                line.left < box.right && box.left < line.right && line.top < box.bottom && box.top < line.bottom,
            );
            if (isHit) found.push(`${value} covers ${label.textContent}`);
          }
        }
        return found;
      });
      expect(covered).toEqual([]);
    });
  }

  test('ends in the same colours, however the failure got there', async ({ page }) => {
    const hero = section(page, 'When it fails, know who to call.');
    await page.waitForTimeout(2600);
    const top = (id: string) =>
      hero
        .locator(`[data-id="${id}"] path`)
        .last()
        .evaluate((path) => getComputedStyle(path.parentElement as Element).getPropertyValue('--top'));
    expect(await top('pay workload')).toBe('rgb(255, 233, 107)');
    expect(await top('nobody server')).toBe('rgb(255, 138, 120)');
    expect(await top('sea workload')).toBe('rgb(228, 223, 255)');
  });
});

test('the Tab key leads past the menu first', async ({ page }) => {
  const skip = page.getByRole('link', { name: 'Skip to the page' });
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS('clip-path', 'none');
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Install petak' }).first()).toBeFocused();
});

test('96 pods become one building', async ({ page }) => {
  const group = section(page, '96 pods are one building');
  const runs = await reach(group.getByRole('button', { name: 'What runs' }));
  const seen = group.getByRole('button', { name: 'What you see' });
  await expect(seen).toHaveAttribute('aria-pressed', 'true');
  await runs.click();
  await expect(runs).toHaveAttribute('aria-pressed', 'true');
  await expect(group.getByText('payment-7d9f-x2x9k')).toHaveCSS('opacity', '1');
  await seen.click();
  await expect(group.getByText('payment ×96')).toHaveCSS('opacity', '1');
  await expect(group.getByText('payment-7d9f-x2x9k')).toHaveCSS('opacity', '0');
});

test.describe('the map of a team', () => {
  test('turns yellow what needs a building, and copies who to call', async ({ page }) => {
    const team = section(page, 'Yellow is affected');
    const database = await reach(team.getByRole('button', { name: /^pg-transactions,/ }));
    await expect(team.getByRole('heading', { name: 'legacy-fraud-vm is holding up 630 assets' })).toBeVisible();
    await database.click();
    await expect(database).toHaveAttribute('aria-pressed', 'true');
    await expect(team.getByRole('heading', { name: 'pg-transactions is holding up 783 assets' })).toBeVisible();
    await expect(team.getByRole('button', { name: /^refund-console, .* affected$/ })).toBeVisible();
    await team.getByRole('button', { name: 'Copy who to call' }).click();
    await expect(team.getByRole('button', { name: 'Copied' })).toBeVisible();
    const text = await pasted(page);
    expect(text.split('\n')[0]).toBe('pg-transactions is down. 783 assets affected.');
    expect(text).toContain('Payment (#team-payment): payment, refund, payment-api, refund-api');
  });

  test('works with a keyboard', async ({ page }) => {
    const team = section(page, 'Yellow is affected');
    const queue = await reach(team.getByRole('button', { name: /^kafka-events,/ }));
    await queue.focus();
    await page.keyboard.press('Enter');
    await expect(team.getByRole('heading', { name: 'kafka-events is holding up 48 assets' })).toBeVisible();
    await expect(queue).toBeFocused();
  });

  test('says so when nobody has to know', async ({ page }) => {
    const team = section(page, 'Yellow is affected');
    await (await reach(team.locator('[data-id="ing-internal"]').first())).click();
    await expect(team.getByRole('heading', { name: 'ing-internal is holding up 2 assets' })).toBeVisible();
    await expect(team.getByText('One group is affected, and it is not on this map.')).toBeVisible();
  });
});

test('shows what changed on a day', async ({ page }) => {
  const history = section(page, 'What changed before it failed?');
  const day = await reach(history.getByRole('slider', { name: 'Day' }));
  await expect(history.getByRole('heading', { name: 'Wednesday, 23 December' })).toBeVisible();
  await day.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(history.getByText('redis-session moved to the Data team')).toBeVisible();
  await page.keyboard.press('Home');
  await expect(day).toHaveAttribute('aria-valuetext', 'Monday, 23 November: nothing changed');
  await expect(history.getByText('Nothing changed on this day.')).toBeVisible();
  await page.keyboard.press('End');
  await expect(history.getByText('search-index lost 1 of 13 instances')).toBeVisible();
  // The busiest day stands far at the back.
  await history.locator('svg > g').nth(5).click({ force: true });
  await expect(history.getByRole('listitem')).toHaveCount(5);
});

test('shows how petak knows about a connection', async ({ page }) => {
  const evidence = section(page, 'Every line has a reason');
  const row = await reach(evidence.getByRole('row', { name: /^merchant payment-api HTTP 80 CSV file/ }));
  await expect(evidence.locator('[data-line][data-faint]')).toHaveCount(0);
  await row.hover();
  await expect(evidence.locator('[data-line="merchant payment-api 0"]')).not.toHaveAttribute('data-faint');
  await expect(evidence.locator('[data-line][data-faint]')).toHaveCount(12);
  await expect(evidence.locator('[data-id="merchant"][data-state="affected"]')).toHaveCount(1);
  await expect(evidence.locator('[data-id="app"][data-state="normal"]')).toHaveCount(1);
  await page.mouse.move(5, 300);
  await expect(evidence.locator('[data-line][data-faint]')).toHaveCount(0);
});

test('every server gets an owner', async ({ page }) => {
  const owners = page.locator('section.nobody');
  await reach(owners.getByRole('button', { name: 'Assign legacy-report-vm' }));
  await expect(owners.getByRole('heading')).toHaveText('Three old servers belong to nobody');
  const ground = () => owners.evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(await ground()).toBe('rgb(61, 11, 47)');
  await expect(owners.getByLabel('Owner of legacy-fraud-vm')).toHaveValue('pay');
  await owners.getByRole('button', { name: 'Assign legacy-report-vm' }).click();
  await expect(owners.getByRole('heading')).toHaveText('Two old servers belong to nobody');
  await owners.getByLabel('Owner of legacy-fraud-vm').selectOption('Platform');
  await owners.getByRole('button', { name: 'Assign legacy-fraud-vm' }).click();
  await expect(owners.getByRole('heading')).toHaveText('One old server belongs to nobody');
  await owners.getByRole('button', { name: 'Assign legacy-batch-vm' }).click();
  await expect(owners.getByRole('heading')).toHaveText('Every server has an owner');
  await expect.poll(ground).toBe('rgb(75, 47, 227)');
  await expect(owners.getByLabel('Owner of legacy-fraud-vm')).toBeDisabled();
  await owners.getByRole('button', { name: 'Take legacy-fraud-vm back' }).click();
  await expect(owners.getByRole('heading')).toHaveText('One old server belongs to nobody');
});

test('plans a maintenance', async ({ page }) => {
  const plan = section(page, 'Tell them before you take it down');
  const add = await reach(plan.getByLabel('Add something that will be away'));
  await expect(plan.getByText('597 assets in 4 teams are affected while they are away:')).toBeVisible();
  await plan.getByRole('button', { name: 'Take payment-api out' }).click();
  await expect(plan.getByText('75 assets in 2 teams are affected while it is away:')).toBeVisible();
  await add.selectOption('search-index');
  await expect(plan.getByText('We plan to take down redis-session and search-index.')).toBeVisible();
  await expect(add).toHaveValue('');
  // A building of the city does the same.
  await plan.locator('[data-id="dat cache"]').click();
  await expect(plan.getByText('We plan to take down search-index.')).toBeVisible();
  await plan.getByRole('button', { name: 'Copy a message for them' }).click();
  expect((await pasted(page)).split('\n')[0]).toBe('We plan to take down search-index.');
  await plan.getByRole('button', { name: 'Take search-index out' }).click();
  await expect(plan.getByText('Nothing is away, so nobody has to know.')).toBeVisible();
  await expect(plan.getByRole('button', { name: 'Copy a message for them' })).toHaveCount(0);
});

test.describe('the command line', () => {
  test('answers the examples', async ({ page }) => {
    const terminal = section(page, 'It answers without the map, too');
    await reach(terminal.getByRole('button', { name: 'A line of a log' }));
    const answer = terminal.getByRole('region', { name: 'Answer' });
    await expect(answer).toContainText('legacy-fraud-vm holds up 630 assets in 4 teams.');
    await terminal.getByRole('button', { name: 'A pod that is long gone' }).click();
    await expect(answer).toContainText('payment holds up 534 assets in 4 teams.');
    await terminal.getByRole('button', { name: 'Two at once' }).click();
    await expect(answer).toContainText('redis-session and payment-api hold up 597 assets in 4 teams.');
    await terminal.getByRole('button', { name: 'A typing mistake' }).click();
    await expect(answer).toContainText('Did you mean payment or payment-api?');
    await terminal.getByRole('button', { name: 'A line of a log' }).click();
    await expect(
      terminal.getByText("petak impact 'dial tcp 192.0.2.29:8443: connect: connection refused'"),
    ).toBeVisible();
  });

  test('answers whatever somebody types', async ({ page }) => {
    const terminal = section(page, 'It answers without the map, too');
    const field = await reach(terminal.getByLabel('$ petak impact'));
    const answer = terminal.getByRole('region', { name: 'Answer' });
    await field.fill('  mobile-gw ');
    await field.press('Enter');
    await expect(answer).toContainText('mobile-gw holds up 4 assets in 1 team.');
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
    await field.fill('<img src=x onerror=alert(1)>');
    await terminal.getByRole('button', { name: 'Ask' }).click();
    await expect(answer).toContainText('there is no asset called <img src=x onerror=alert(1)>');
    await field.fill('   ');
    await field.press('Enter');
    await expect(answer).toContainText('there is no asset called <img');
  });

  test('gives away its links and commands', async ({ page }) => {
    const terminal = section(page, 'It answers without the map, too');
    await (await reach(terminal.getByRole('button', { name: 'Copy the link' }))).click();
    expect(await pasted(page)).toBe('https://petak.example.com/open?q=payment-prod/payment-7d9f8b6c5d-x2x9k');
    await terminal.getByRole('button', { name: 'Copy the command' }).click();
    expect(await pasted(page)).toContain('curl --header "Authorization: Bearer $PETAK_BOT_TOKEN"');
  });
});

test('asks what it cannot see', async ({ page }) => {
  const clues = section(page, 'What it cannot see, it asks');
  const redis = await reach(clues.getByRole('button', { name: 'cart-redis' }));
  await expect(clues.getByText('Known for 1 of 7')).toBeVisible();
  await expect(clues.locator('[data-line]')).toHaveCount(3);
  await redis.click();
  await expect(redis).toHaveAttribute('aria-pressed', 'true');
  await expect(clues.getByText('Known for 2 of 7')).toBeVisible();
  await expect(clues.locator('[data-line]')).toHaveCount(4);
  await expect(clues.locator('[data-id="cart-redis"][data-state="normal"]')).toHaveCount(1);
  await redis.click();
  await expect(clues.getByText('Known for 1 of 7')).toBeVisible();
  for (const name of [
    'payment',
    'checkout-postgresql',
    'cart-redis',
    'elasticsearch',
    'kafka',
    'postgresql',
    'Nothing',
  ]) {
    await clues.getByRole('button', { name, exact: true }).click();
  }
  await expect(clues.getByText('petak knows what all seven of them call')).toBeVisible();
});

test('says so when the browser does not let it copy', async ({ page }) => {
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('not allowed'));
  });
  const team = section(page, 'Yellow is affected');
  await (await reach(team.getByRole('button', { name: 'Copy who to call' }))).click();
  await expect(team.getByRole('button', { name: 'Could not copy' })).toBeVisible();
});

test('copies one command at a time', async ({ page }) => {
  const install = section(page, 'Try it on your own machine');
  await (await reach(install.getByRole('button', { name: 'Copy: git clone' }))).click();
  expect(await pasted(page)).toBe('git clone https://github.com/TuanOnta/Petak.git');
  await install.getByRole('button', { name: 'Copy: just seed demo' }).click();
  expect(await pasted(page)).toBe('just seed demo');
  await expect(install.getByRole('img')).toBeVisible();
});

test('moves nothing for people who asked for that', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  const running = () =>
    page.evaluate(() => document.getAnimations().filter((one) => one.playState === 'running').length);
  expect(await running()).toBe(0);
  const group = section(page, '96 pods are one building');
  await reach(group.getByRole('button', { name: 'What runs' }));
  await expect(group.getByRole('button', { name: 'What you see' })).toHaveAttribute('aria-pressed', 'true');
  expect(await running()).toBe(0);
});
