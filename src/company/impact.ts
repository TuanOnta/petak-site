// What is affected when something fails. The rules are those of `petak-core`, as far as the demo company needs them:
// follow every connection backwards, from what fails to whoever calls it.

import { callersOf, EDGES, FLOWS, groupOf, NOBODY } from './world';

export interface Affected {
  readonly name: string;
  /** Steps from what fails. */
  readonly distance: number;
}

export interface AffectedTeam {
  /** `null` means that these groups have no owner, so there is nobody to call. */
  readonly team: string | null;
  readonly distance: number;
  readonly assets: number;
  /** Nearest first. */
  readonly groups: readonly string[];
}

/** The failure goes from one district to another. */
export interface Crossing {
  readonly from: string;
  readonly to: string;
  /** Steps from what fails to where it leaves `from`. */
  readonly distance: number;
  readonly flows: readonly number[];
}

export interface Impact {
  readonly starts: readonly string[];
  /** Nearest first, then by name. What fails itself is not in it. */
  readonly groups: readonly Affected[];
  readonly assets: number;
  /** Nearest first, then the one with the most affected groups. */
  readonly teams: readonly AffectedTeam[];
  /** Nearest first. */
  readonly crossings: readonly Crossing[];
}

const byDistance = (a: Affected, b: Affected) => a.distance - b.distance || (a.name < b.name ? -1 : 1);

const spread = (starts: readonly string[]): Affected[] => {
  const seen = new Map<string, number>(starts.map((name) => [name, 0]));
  // Whatever is added while this runs gets its turn too.
  for (const [name, distance] of seen)
    for (const caller of callersOf(name)) if (!seen.has(caller)) seen.set(caller, distance + 1);
  return [...seen]
    .filter(([name]) => !starts.includes(name))
    .map(([name, distance]) => ({ name, distance }))
    .sort(byDistance);
};

const teamsOf = (groups: readonly Affected[]): AffectedTeam[] => {
  const found = new Map<string | null, { distance: number; assets: number; groups: string[] }>();
  for (const { name, distance } of groups) {
    const { team, members } = groupOf(name);
    const one = found.get(team) ?? { distance, assets: 0, groups: [] };
    one.assets += members;
    one.groups.push(name);
    found.set(team, one);
  }
  return [...found]
    .map(([team, one]) => ({ team, ...one }))
    .sort(
      (a, b) =>
        Number(a.team === null) - Number(b.team === null) ||
        a.distance - b.distance ||
        b.groups.length - a.groups.length ||
        ((a.team ?? '') < (b.team ?? '') ? -1 : 1),
    );
};

/**
 * How the failure spreads from district to district. When several journeys use the same connections, and one of them
 * ends at what fails, then only that one carries the failure.
 */
const crossingsOf = (starts: readonly string[], groups: readonly Affected[]): Crossing[] => {
  const hit = new Map([
    ...starts.map((name) => [name, 0] as const),
    ...groups.map((g) => [g.name, g.distance] as const),
  ]);
  const ending = new Set(EDGES.filter((edge) => starts.includes(edge.to)).flatMap((edge) => edge.flows));
  const found = new Map<string, { from: string; to: string; distance: number; flows: Set<number> }>();
  for (const { from: caller, to: needed, flows } of EDGES) {
    const distance = hit.get(needed);
    if (distance === undefined || !hit.has(caller) || starts.includes(caller)) continue;
    const [from, to] = [groupOf(needed).team ?? NOBODY, groupOf(caller).team ?? NOBODY];
    if (from === to) continue;
    const one = found.get(`${from} ${to}`) ?? { from, to, distance, flows: new Set<number>() };
    one.distance = Math.min(one.distance, distance);
    for (const flow of flows) one.flows.add(flow);
    found.set(`${from} ${to}`, one);
  }
  return [...found.values()]
    .map(({ flows, ...one }) => {
      const own = [...flows].filter((flow) => ending.has(flow));
      return { ...one, flows: (own.length > 0 ? own : [...flows]).sort() };
    })
    .sort((a, b) => a.distance - b.distance);
};

const known = new Map<string, Impact>();

/** What is affected when all of these fail at the same time. */
export const impactOf = (...starts: readonly string[]): Impact => {
  const key = starts.join(' ');
  let impact = known.get(key);
  if (!impact) {
    const groups = spread(starts);
    impact = {
      starts,
      groups,
      assets: groups.reduce((sum, { name }) => sum + groupOf(name).members, 0),
      teams: teamsOf(groups),
      crossings: crossingsOf(starts, groups),
    };
    known.set(key, impact);
  }
  return impact;
};

/** How many teams there are to call. */
export const teamsToCall = (impact: Impact): number => impact.teams.filter((one) => one.team !== null).length;

export const flowName = (flow: number): string => FLOWS[flow] ?? '';
