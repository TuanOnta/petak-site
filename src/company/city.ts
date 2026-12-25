// The city of the demo company: one district for every team, and in it one building for every kind of asset.

import type { Point } from '../city/iso';
import type { BuildingLook, LabelLook, LineLook, Looks } from '../city/looks';
import type { SceneInput } from '../city/scene';
import { type Impact, impactOf } from './impact';
import { type AssetType, TEAM_ICON, TYPES } from './types';
import { number } from './words';
import { DISTRICTS, EDGES, GROUPS, groupOf, homeOf, NOBODY } from './world';

const SIZE = 160;
const STEP = 230;
const BUILDING = 50;
const CORNERS = [
  [12, 12],
  [98, 12],
  [12, 98],
  [98, 98],
] as const;
/** Lines run through the middle of a district, between its buildings. So many fit next to each other. */
const AISLE = [0, 8, -8, 15, -15] as const;

interface CityBuilding {
  readonly id: string;
  readonly district: string;
  readonly type: AssetType;
  readonly assets: number;
  /** Of everything it stands for, the one that holds up the most. A click on the building lets this one fail. */
  readonly main: string;
}

interface CityDistrict {
  readonly id: string;
  readonly name: string;
  readonly column: number;
  readonly row: number;
  readonly assets: number;
  readonly buildings: readonly CityBuilding[];
}

interface CityLine {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly flow: number;
}

const buildingsOf = (district: string): CityBuilding[] => {
  const types = new Map<AssetType, string[]>();
  for (const { name, type } of GROUPS) {
    if (homeOf(name) === district) types.set(type, [...(types.get(type) ?? []), name]);
  }
  return [...types]
    .map(([type, names]) => ({
      id: `${district} ${type}`,
      district,
      type,
      assets: names.reduce((sum, name) => sum + groupOf(name).members, 0),
      main: names.reduce((best, name) => (impactOf(name).assets > impactOf(best).assets ? name : best)),
    }))
    .sort((a, b) => b.assets - a.assets || (TYPES[a.type].name < TYPES[b.type].name ? -1 : 1))
    .slice(0, CORNERS.length);
};

export const CITY: readonly CityDistrict[] = DISTRICTS.map(({ id, name, slot }) => ({
  id,
  name,
  column: slot % 3,
  row: Math.floor(slot / 3),
  // A district may have more kinds of assets than buildings, and all of them count.
  assets: GROUPS.reduce((sum, group) => sum + (homeOf(group.name) === id ? group.members : 0), 0),
  buildings: buildingsOf(id),
}));

/** One line for every journey between two districts, however many connections it stands for. */
const LINES: readonly CityLine[] = (() => {
  const lines = new Map<string, CityLine>();
  for (const { from, to, flows } of EDGES) {
    const ends = [homeOf(from), homeOf(to)] as const;
    if (ends[0] === ends[1]) continue;
    for (const flow of flows) {
      const id = [...[...ends].sort(), flow].join(' ');
      if (!lines.has(id)) lines.set(id, { id, from: ends[0], to: ends[1], flow });
    }
  }
  return [...lines.values()];
})();

const at = (id: string): CityDistrict => {
  const district = CITY.find((one) => one.id === id);
  if (!district) throw new Error(`the city has no district ${id}`);
  return district;
};

const middle = ({ column, row }: CityDistrict): Point => ({ x: column * STEP + SIZE / 2, y: row * STEP + SIZE / 2 });

/** Taller means more assets of this type. The largest one decides the scale. */
const heightOf = (assets: number, most: number): number => 16 + 68 * Math.sqrt(assets / Math.max(1, most));

export const cityScene = (): SceneInput => {
  const most = Math.max(...CITY.flatMap((district) => district.buildings.map((building) => building.assets)));
  return {
    grounds: CITY.map(({ id, column, row }) => ({ id, x: column * STEP, y: row * STEP, width: SIZE, depth: SIZE })),
    lines: LINES.map(({ id, from, to, flow }) => {
      const [a, b] = [middle(at(from)), middle(at(to))];
      const lane = AISLE[flow] ?? 0;
      const points = [
        { x: a.x + lane, y: a.y + lane },
        { x: b.x + lane, y: a.y + lane },
        { x: b.x + lane, y: b.y + lane },
      ];
      return {
        id,
        width: 5,
        points: points.filter((p, i) => i === 0 || p.x !== points[i - 1]?.x || p.y !== points[i - 1]?.y),
      };
    }),
    buildings: CITY.flatMap(({ column, row, buildings }) =>
      buildings.map(({ id, type, assets }, i) => {
        const [dx, dy] = CORNERS[i] ?? CORNERS[0];
        const { shape, icon } = TYPES[type];
        return {
          id,
          shape,
          icon,
          x: column * STEP + dx,
          y: row * STEP + dy,
          size: BUILDING,
          height: heightOf(assets, most),
        };
      }),
    ),
    signs: CITY.map(({ id, column, row }) => ({ id, x: column * STEP + SIZE, y: row * STEP + SIZE })),
  };
};

/** Colours of the city while something fails, or while nothing does. */
export const cityLooks = (impact: Impact | undefined): Looks => {
  const failing = new Set((impact?.starts ?? []).map((name) => `${homeOf(name)} ${groupOf(name).type}`));
  const teams = new Map((impact?.teams ?? []).map((one) => [one.team ?? NOBODY, one]));
  const types = new Set((impact?.groups ?? []).map(({ name }) => `${homeOf(name)} ${groupOf(name).type}`));

  const buildings = CITY.flatMap((district) =>
    district.buildings.map(({ id }): [string, BuildingLook] => {
      if (failing.has(id)) return [id, { state: 'failed', starts: true }];
      if (types.has(id)) return [id, { state: 'affected', step: teams.get(district.id)?.distance }];
      return [id, { state: district.id === NOBODY && !impact ? 'failed' : 'normal' }];
    }),
  );
  const lines = LINES.map(({ id, from, to, flow }): [string, LineLook] => {
    if (!impact) return [id, { flow }];
    const crossing = impact.crossings.find(
      (one) =>
        ((one.from === to && one.to === from) || (one.from === from && one.to === to)) && one.flows.includes(flow),
    );
    if (!crossing) return [id, { flow, faint: true }];
    // The line runs from who calls to who is called, and a failure usually goes the other way.
    return [id, { flow, running: true, against: crossing.from !== from, step: crossing.distance }];
  });
  const labels = CITY.map(({ id, name, assets }): [string, LabelLook] => {
    const hit = teams.get(id);
    const base = { icon: TEAM_ICON, name, count: number(assets) };
    if (hit)
      return [
        id,
        { ...base, look: 'affected', count: `${number(hit.assets)} of ${number(assets)}`, step: hit.distance },
      ];
    if (impact?.starts.some((start) => homeOf(start) === id)) return [id, { ...base, look: 'failed' }];
    return [id, { ...base, look: id === NOBODY && !impact ? 'nobody' : 'plain' }];
  });
  return {
    grounds: new Map([[NOBODY, 'nobody']]),
    buildings: new Map(buildings),
    lines: new Map(lines),
    labels: new Map(labels),
  };
};

const mains = new Map(CITY.flatMap(({ buildings }) => buildings.map(({ id, main }) => [id, main] as const)));

/** What fails when somebody picks this building. */
export const mainOf = (building: string): string | undefined => mains.get(building);
