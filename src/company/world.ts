// The demo company of petak: a small company that does not exist. `world.json` is the same file as in the repository of
// petak, where the correct answers are known.

import type { AssetType } from './types';
import world from './world.json';

export interface Group {
  readonly name: string;
  readonly type: AssetType;
  /** How many assets it stands for. */
  readonly members: number;
  /** The ID of a team, or `null` when nobody owns it. */
  readonly team: string | null;
}

export interface Team {
  readonly id: string;
  readonly name: string;
  /** Its fixed place in the city. */
  readonly slot: number;
  readonly channel: string;
}

export interface Edge {
  /** `from` needs `to`. */
  readonly from: string;
  readonly to: string;
  /** The places in `FLOWS` of the journeys that use it. */
  readonly flows: readonly number[];
}

/** Everything without an owner stands in a district of its own. */
export const NOBODY = 'nobody';
const NOBODY_SLOT = 8;

/** The journeys that somebody has named. The one called "Internal" is what every other connection is. */
export const FLOWS: readonly string[] = ['Checkout', 'Payment', 'Refund', 'Search'];

export const TEAMS: readonly Team[] = world.teams.map(({ id, name, citySlot }) => ({
  id,
  name,
  slot: citySlot,
  channel: `#team-${name.toLowerCase().split(' ')[0]}`,
}));

/** In the order of their names, which is also the order in which petak lists them. */
export const GROUPS: readonly Group[] = world.groups
  .map(({ name, type, members, team }) => ({ name, type: type as AssetType, members, team }))
  .sort((a, b) => (a.name < b.name ? -1 : 1));

export const EDGES: readonly Edge[] = world.edges.map(({ from, to, flows }) => ({
  from,
  to,
  flows: flows.map((flow) => FLOWS.indexOf(flow)).filter((flow) => flow >= 0),
}));

export const ASSETS = GROUPS.reduce((sum, group) => sum + group.members, 0);

const groups = new Map(GROUPS.map((group) => [group.name, group]));
const teams = new Map(TEAMS.map((team) => [team.id, team]));

export const isGroup = (name: string): boolean => groups.has(name);

export const groupOf = (name: string): Group => {
  const group = groups.get(name);
  if (!group) throw new Error(`the demo company has no ${name}`);
  return group;
};

export const teamOf = (id: string | null): Team | undefined => (id === null ? undefined : teams.get(id));

/** The district a group stands in. */
export const homeOf = (name: string): string => groupOf(name).team ?? NOBODY;

export interface District {
  readonly id: string;
  readonly name: string;
  readonly slot: number;
}

export const DISTRICTS: readonly District[] = [
  ...TEAMS.map(({ id, name, slot }) => ({ id, name, slot })),
  { id: NOBODY, name: 'No owner', slot: NOBODY_SLOT },
];

const callers = new Map<string, string[]>();
const needs = new Map<string, string[]>();
for (const { from, to } of EDGES) {
  callers.set(to, [...(callers.get(to) ?? []), from]);
  needs.set(from, [...(needs.get(from) ?? []), to]);
}

/** Whatever calls this, directly. */
export const callersOf = (name: string): readonly string[] => callers.get(name) ?? [];
/** Whatever this calls, directly. */
export const needsOf = (name: string): readonly string[] => needs.get(name) ?? [];
