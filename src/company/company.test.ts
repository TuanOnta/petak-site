import { describe, expect, it } from 'vitest';
import { ask, plannedMessage, whoToCall } from './answer';
import answers from './answers.json';
import { CITY, mainOf } from './city';
import { CHANGES, DAYS, longDay } from './history';
import { impactOf } from './impact';
import { ASSETS, GROUPS, isGroup, TEAMS, teamOf } from './world';

const CHANGED = '\n\nChanged lately, in it or in what it needs (UTC):\n';

describe('the demo company', () => {
  it('is as large as petak says', () => {
    expect([TEAMS.length, GROUPS.length, ASSETS]).toEqual([8, 51, 1347]);
    expect(CITY.map(({ name, assets }) => [name, assets])).toEqual([
      ['Mobile', 472],
      ['Merchant', 243],
      ['Search', 141],
      ['Platform', 18],
      ['Payment', 243],
      ['Data', 55],
      ['Partner', 123],
      ['Internal tools', 49],
      ['No owner', 3],
    ]);
  });

  it('has a main asset behind every building of the city', () => {
    expect(mainOf('dat database')).toBe('pg-transactions');
    expect(mainOf('nobody server')).toBe('legacy-report-vm');
    for (const { buildings } of CITY) for (const { main } of buildings) expect(isGroup(main)).toBe(true);
  });
});

// `answers.json` was written by the real petak: every asset of the demo company, and texts that people paste.
describe('the answers', () => {
  it.each(answers.map((one) => [one.ask.join(' + '), one] as const))('are those of petak for %s', (_, one) => {
    const { text, found } = ask(one.ask);
    if (one.error !== undefined) {
      expect(text).toBe(one.error);
      expect(found).toEqual([]);
      return;
    }
    const [answer = '', changes = ''] = text.split(CHANGED);
    expect(answer).toBe(one.text);
    const texts = changes ? changes.split('\n').map((line) => line.replace(/^ {2}\d\d \w+ \d\d:\d\d {2}/, '')) : [];
    expect(texts).toEqual(one.changes);
    const impact = impactOf(...found);
    expect([impact.assets, impact.groups.length]).toEqual([one.assets, one.groups]);
    const teams = impact.teams.map(({ team, distance, assets }) => [teamOf(team)?.name ?? null, distance, assets]);
    expect(teams).toEqual(one.teams);
  });
});

describe('the messages', () => {
  it('say whom to call', () => {
    expect(whoToCall(impactOf('legacy-fraud-vm'))).toBe(
      [
        'legacy-fraud-vm is down. 630 assets affected.',
        'Payment (#team-payment): payment, payment-api',
        'Merchant (#team-merchant): merchant, merchant-api, merchant-gw',
        'Platform (#team-platform): ing-checkout, lb-public',
        'Mobile (#team-mobile): app, feed, app-api, feed-api, mobile-gw, mobile-edge',
      ].join('\n'),
    );
  });

  it('say what a maintenance affects', () => {
    expect(plannedMessage(impactOf('redis-session'))).toBe(
      [
        'We plan to take down redis-session.',
        '75 assets in 2 teams are affected while it is away:',
        'Payment (#team-payment): checkout, checkout-api',
        'Platform (#team-platform): ing-checkout, lb-public',
      ].join('\n'),
    );
    expect(plannedMessage(impactOf('lb-public', 'mobile-edge'))).toBe(
      'We plan to take down lb-public and mobile-edge.\nNothing else is affected while they are away.',
    );
  });
});

describe('the history', () => {
  it('ends on the day of the failure, and only talks about assets that exist', () => {
    expect(longDay(0)).toBe('Thursday, 24 December');
    expect(DAYS).toHaveLength(32);
    expect(DAYS.at(-1)).toMatchObject({ ago: 0, column: 3, row: 4 });
    expect(DAYS.flatMap((day) => day.changes)).toHaveLength(CHANGES.length);
    for (const { assets, text } of CHANGES) {
      for (const name of assets) if (name) expect(isGroup(name) && text.includes(name)).toBe(true);
    }
  });

  it('goes from new to old', () => {
    const order = CHANGES.map(({ day, time }) => `${String(99 - day)} ${time}`);
    expect(order).toEqual([...order].sort().reverse());
  });
});
