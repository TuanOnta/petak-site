// Closer maps of the demo company, on which every building is one group. `maps.json` holds where everything stands. The
// layout engine of petak worked that out, so these maps look like in the app.

import { heightOf } from '../city/building';
import type { BuildingLook, LabelLook, LineLook, Looks } from '../city/looks';
import type { SceneInput } from '../city/scene';
import { type Impact, impactOf } from './impact';
import maps from './maps.json';
import { TYPES } from './types';
import { count, number } from './words';
import { groupOf, homeOf, NOBODY, teamOf } from './world';

interface StoredMap {
  readonly places: Readonly<Record<string, readonly number[]>>;
  readonly grounds: readonly {
    readonly id: string;
    readonly name: readonly string[];
    readonly text: number;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly depth: number;
  }[];
  readonly lines: readonly {
    readonly from: string;
    readonly to: string;
    readonly flow?: number;
    readonly points: readonly (readonly number[])[];
  }[];
}

/** The length of a side of a building. */
const SIZE = 64;

/**
 * The Payment team and what it touches, and the ways from the phone to the database. Each one has a smaller version for
 * phones: the most important buildings only, and one of the two ways as a staircase.
 */
export const MAPS: Readonly<Record<'payment' | 'small' | 'route' | 'stairs', StoredMap>> = maps;

const lineId = ({ from, to, flow }: StoredMap['lines'][number]): string => `${from} ${to} ${flow ?? ''}`;

export const mapScene = (map: StoredMap): SceneInput => ({
  grounds: map.grounds,
  lines: map.lines.map((line) => ({
    id: lineId(line),
    points: line.points.map(([x = 0, y = 0]) => ({ x, y })),
  })),
  buildings: Object.entries(map.places).map(([name, [x = 0, y = 0]]) => {
    const { shape, icon } = TYPES[groupOf(name).type];
    return { id: name, shape, icon, x, y, size: SIZE, height: heightOf(impactOf(name).groups.length) };
  }),
  labels: Object.keys(map.places).map((name) => {
    const { members } = groupOf(name);
    return { building: name, name, count: members > 1 ? `×${number(members)}` : '' };
  }),
});

const grounds: Looks['grounds'] = new Map([[NOBODY, 'nobody']]);

/** "payment, 96 pods, owned by Payment, affected" */
const spoken = (name: string, state: BuildingLook['state']): string => {
  const { type, members, team } = groupOf(name);
  const owner = teamOf(team);
  const size = members > 1 ? count(members, 'asset') : TYPES[type].name.toLowerCase();
  return `${name}, ${size}, ${owner ? `owned by ${owner.name}` : 'no owner'}${state === 'normal' ? '' : `, ${state}`}`;
};

/** Colours of a map while something fails. */
export const impactLooks = (map: StoredMap, impact: Impact): Looks => {
  const steps = new Map(impact.groups.map(({ name, distance }) => [name, distance]));
  for (const name of impact.starts) steps.set(name, 0);
  const names = Object.keys(map.places);
  const stateOf = (name: string): BuildingLook['state'] =>
    impact.starts.includes(name) ? 'failed' : steps.has(name) ? 'affected' : 'normal';
  const stepOf = (name: string) => (stateOf(name) === 'affected' ? steps.get(name) : undefined);
  return {
    grounds,
    buildings: new Map(
      names.map((name) => [name, { state: stateOf(name), step: stepOf(name), starts: impact.starts.includes(name) }]),
    ),
    lines: new Map(
      map.lines.map((line): [string, LineLook] => {
        const { from, to, flow } = line;
        if (!steps.has(from) || !steps.has(to) || impact.starts.includes(from))
          return [lineId(line), { flow, faint: true }];
        return [lineId(line), { flow, running: true, against: true, step: steps.get(to) }];
      }),
    ),
    labels: new Map(
      names.map((name): [string, LabelLook] => {
        const state = stateOf(name);
        return [
          name,
          {
            look: state === 'affected' || state === 'failed' ? state : 'plain',
            icon: TYPES[groupOf(name).type].icon,
            spoken: spoken(name, state),
            pressed: state === 'failed',
            step: stepOf(name),
          },
        ];
      }),
    ),
  };
};

/** Colours of a map that shows a way from one asset to another. With `only`, every other step of it steps back. */
export const routeLooks = (map: StoredMap, start: string, only?: string): Looks => {
  const steps = new Map([[start, 0]]);
  for (const [name, step] of steps)
    for (const { from, to } of map.lines) if (from === name && !steps.has(to)) steps.set(to, step + 1);
  const isOn = (from: string, to: string) => only === undefined || only === `${from} ${to}`;
  const near = new Set(only?.split(' '));
  const names = Object.keys(map.places);
  const isLit = (name: string) => only === undefined || near.has(name);
  return {
    grounds,
    buildings: new Map(names.map((name) => [name, { state: isLit(name) ? 'affected' : 'normal' }])),
    lines: new Map(
      map.lines.map((line): [string, LineLook] => {
        const { from, to, flow } = line;
        return [lineId(line), isOn(from, to) ? { flow, running: true, step: steps.get(from) } : { flow, faint: true }];
      }),
    ),
    labels: new Map(
      names.map((name) => [name, { look: isLit(name) ? 'affected' : 'plain', icon: TYPES[groupOf(name).type].icon }]),
    ),
  };
};

export interface Step {
  readonly from: string;
  readonly to: string;
  /** Such as "HTTPS 443". */
  readonly over: string;
  /** Such as "Ingress rule". */
  readonly foundIn: string;
}

/** Every connection of a map, and how petak knows about it. */
export const stepsOf = (names: readonly string[]): Step[] =>
  names.slice(1).map((to, i) => {
    const from = names[i] ?? '';
    return { from, to, over: TYPES[groupOf(to).type].over, foundIn: TYPES[groupOf(from).type].foundIn };
  });

/** The groups of this impact that stand on this map, and those that do not. */
export const outside = (map: StoredMap, impact: Impact): number =>
  impact.groups.filter(({ name }) => !(name in map.places)).length;

export const isNobodys = (name: string): boolean => homeOf(name) === NOBODY;
