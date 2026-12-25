// The words around an impact: what the command line prints, and what the buttons of petak copy.

import { lately } from './history';
import { type Impact, impactOf, teamsToCall } from './impact';
import { read } from './paste';
import { count, few, listed } from './words';
import { teamOf } from './world';

/** The names of one team that the command line prints. The rest is only counted. */
const NAMES = 8;
/** Names that someone may have meant. */
const NEAR = 5;
/** One instance of the index is lost, and petak says so whenever somebody asks about it. */
const LOST: ReadonlyMap<string, string> = new Map([['search-index', '1 of 13 instances of search-index is missing.']]);

const channelOf = (id: string | null): string => {
  const team = teamOf(id);
  return team ? `${team.name} (${team.channel})` : 'No owner';
};

/** What "Copy who to call" copies. */
export const whoToCall = (impact: Impact): string =>
  [
    `${listed(impact.starts)} ${impact.starts.length === 1 ? 'is' : 'are'} down. ${count(impact.assets, 'asset')} affected.`,
    ...impact.teams.map((one) => `${channelOf(one.team)}: ${few(one.groups, 12)}`),
  ].join('\n');

/** The message for the teams that have to know about a maintenance. */
export const plannedMessage = (impact: Impact): string => {
  const away = impact.starts.length === 1 ? 'it is' : 'they are';
  const names = impact.starts;
  const all = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  const start = `We plan to take down ${all}.`;
  if (impact.groups.length === 0) return `${start}\nNothing else is affected while ${away} away.`;
  const teams = teamsToCall(impact);
  const where = teams > 0 ? ` in ${count(teams, 'team')}` : '';
  const affected = `${count(impact.assets, 'asset')}${where} ${impact.assets === 1 ? 'is' : 'are'} affected`;
  return [
    start,
    `${affected} while ${away} away:`,
    ...impact.teams.map((one) => `${channelOf(one.team)}: ${few(one.groups, 12)}`),
  ].join('\n');
};

export interface Answer {
  /** The text that `petak impact` prints. */
  readonly text: string;
  /** What it understood. Empty when it found nothing. */
  readonly found: readonly string[];
}

/** "a", "a or b", or "a, b, or c". */
const oneOf = (names: readonly string[]) => listed(names, 'or');

const explain = (starts: readonly string[]): string => {
  const impact = impactOf(...starts);
  const hold = starts.length === 1 ? 'holds' : 'hold';
  const teams = teamsToCall(impact);
  const lines = [
    impact.assets === 0
      ? `${listed(starts)} ${hold} up nothing else that petak knows of.`
      : `${listed(starts)} ${hold} up ${count(impact.assets, 'asset')}${teams > 0 ? ` in ${count(teams, 'team')}` : ''}.`,
  ];
  lines.push(...starts.flatMap((name) => LOST.get(name) ?? []));
  const calls = impact.teams.map((one) => [
    one.team === null ? 'Nobody owns' : `Call ${channelOf(one.team)}`,
    one.groups.length > NAMES
      ? `${one.groups.slice(0, NAMES).join(', ')}, and ${one.groups.length - NAMES} more`
      : one.groups.join(', '),
  ]);
  const width = Math.max(0, ...calls.map(([who = '']) => who.length));
  if (calls.length > 0) lines.push('', ...calls.map(([who = '', names]) => `  ${who.padEnd(width)}  ${names}`));
  const changes = lately(starts);
  if (changes.length > 0) {
    lines.push('', 'Changed lately, in it or in what it needs (UTC):');
    lines.push(...changes.map(({ when, text }) => `  ${when}  ${text}`));
  }
  return lines.join('\n');
};

/** Answers like `petak impact`. */
export const ask = (names: readonly string[]): Answer => {
  const starts: string[] = [];
  for (const name of names) {
    const { only, several, near } = read(name);
    if (only) {
      if (!starts.includes(only)) starts.push(only);
      continue;
    }
    if (several.length > 1) {
      return {
        found: [],
        text: `Error: this names several assets, such as ${listed(several.slice(0, NEAR))}. Ask about one of them`,
      };
    }
    const meant = near.slice(0, NEAR);
    return {
      found: [],
      text: `Error: there is no asset called ${name}${meant.length > 0 ? `. Did you mean ${oneOf(meant)}?` : ''}`,
    };
  }
  return { found: starts, text: explain(starts) };
};
