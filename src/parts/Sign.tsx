// The signs of the legend. Each one is a very small map.

import type { Looks } from '../city/looks';
import { Picture } from '../city/Picture';
import { compose, type SceneInput } from '../city/scene';
import { type AssetType, TYPES } from '../company/types';

export type SignName = 'district' | 'building' | 'line' | 'affected' | 'nobody' | 'tall';

const PLOT = 124;
const plot = { id: 'plot', x: 0, y: 0, width: PLOT, depth: PLOT };
const building = (id: string, type: AssetType, x: number, y: number, size: number, height: number) => ({
  id,
  shape: TYPES[type].shape,
  icon: TYPES[type].icon,
  x,
  y,
  size,
  height,
});

const SIGNS: Readonly<Record<SignName, { readonly input: SceneInput; readonly looks: Looks }>> = {
  district: {
    input: { grounds: [{ ...plot, name: ['Payment'], text: 24 }], lines: [], buildings: [] },
    looks: {},
  },
  building: {
    input: { grounds: [plot], lines: [], buildings: [building('a', 'workload', 28, 28, 68, 62)] },
    looks: {},
  },
  line: {
    input: {
      grounds: [plot],
      lines: [
        {
          id: 'l',
          points: [
            { x: 30, y: 62 },
            { x: 98, y: 62 },
          ],
        },
      ],
      buildings: [building('a', 'service', 8, 44, 36, 26), building('b', 'database', 82, 44, 36, 34)],
    },
    looks: { lines: new Map([['l', { flow: 0, running: true }]]) },
  },
  affected: {
    input: { grounds: [plot], lines: [], buildings: [building('a', 'service', 30, 30, 64, 46)] },
    looks: { buildings: new Map([['a', { state: 'affected' }]]) },
  },
  nobody: {
    input: { grounds: [plot], lines: [], buildings: [building('a', 'server', 30, 30, 64, 46)] },
    looks: { grounds: new Map([['plot', 'nobody']]), buildings: new Map([['a', { state: 'failed' }]]) },
  },
  tall: {
    input: {
      grounds: [plot],
      lines: [],
      buildings: [building('a', 'database', 14, 38, 46, 100), building('b', 'database', 70, 38, 40, 22)],
    },
    looks: {},
  },
};

export const Sign = ({ name, title }: { name: SignName; title: string }) => {
  const { input, looks } = SIGNS[name];
  return <Picture scene={compose(input, { width: 400, height: 400, most: 1 })} looks={looks} title={title} />;
};
