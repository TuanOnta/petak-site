// 96 pods, and the one building that petak draws for them. It is built of exactly these pods.

import { useMemo, useState } from 'preact/hooks';
import { box, flat, type Part, type Point, project, SLAB, solid } from '../city/iso';
import { COUNT, DRAWING, GROUND, LABEL, NAME, Parts, SOLID } from '../city/Picture';
import { mayMove, useSeen } from './hooks';
import styles from './Pods.module.css';

const SIDE = 20;
const STEP = 31;
const COLUMNS = 12;
const ROWS = 8;
const EDGE = 26;
const NAMES = 52;
const WIDTH = COLUMNS * STEP - (STEP - SIDE) + 2 * EDGE;
const DEPTH = ROWS * STEP - (STEP - SIDE) + 2 * EDGE + NAMES;

/** Four towers of two by two pods, and how many of them lie on top of each other. That makes 96. */
const LAYERS = [5, 8, 6, 5];
const FAR = 2 * SIDE + 14;
const START: Point = { x: (WIDTH - FAR - 2 * SIDE) / 2, y: (DEPTH - NAMES - FAR - 2 * SIDE) / 2 + 10 };

interface Pod {
  readonly parts: readonly Part[];
  /** From its place in the building to its place on the ground. */
  readonly x: string;
  readonly y: string;
  readonly layer: number;
}

const PODS: readonly Pod[] = (() => {
  const places = LAYERS.flatMap((layers, tower) =>
    Array.from({ length: layers * 4 }, (_, i) => ({
      x: START.x + (tower % 2) * FAR + (i % 2) * SIDE,
      y: START.y + Math.floor(tower / 2) * FAR + (Math.floor(i / 2) % 2) * SIDE,
      layer: Math.floor(i / 4),
    })),
  );
  // Both orders run from the back to the front, so no pod is ever painted over one that stands before it.
  const cells = Array.from({ length: COLUMNS * ROWS }, (_, i) => ({
    column: i % COLUMNS,
    row: Math.floor(i / COLUMNS),
  }));
  cells.sort((a, b) => a.column + a.row - b.column - b.row || a.column - b.column);
  return places.map(({ x, y, layer }, i) => {
    const { column, row } = cells[i] ?? { column: 0, row: 0 };
    const to = project(EDGE + column * STEP, EDGE + row * STEP, SLAB);
    const from = project(x, y, SLAB + layer * SIDE);
    return {
      parts: solid(box(x, y, SIDE, SIDE), SLAB + layer * SIDE, SIDE),
      x: `${(to.x - from.x).toFixed(1)}px`,
      y: `${(to.y - from.y).toFixed(1)}px`,
      layer,
    };
  });
})();

const TOP = -104;
const [LEFT, RIGHT, BOTTOM] = [project(0, DEPTH).x - 8, project(WIDTH, 0).x + 8, project(WIDTH, DEPTH).y + 8];
const placed = (x: number, y: number, z: number) => {
  const at = project(x, y, z);
  return {
    left: `${(((at.x - LEFT) / (RIGHT - LEFT)) * 100).toFixed(2)}%`,
    top: `${(((at.y - TOP) / (BOTTOM - TOP)) * 100).toFixed(2)}%`,
  };
};

/** A few of the names that Kubernetes gives them, and where these pods stand. */
const NAMED = [
  ['payment-7d9f-2cf5x', 2, 1],
  ['payment-7d9f-x2x9k', 9, 2],
  ['payment-7d9f-kq7zt', 3, 6],
] as const;

export const Pods = () => {
  const [apart, setApart] = useState(false);
  const stage = useSeen<HTMLDivElement>(() => {
    if (!mayMove()) return;
    // Everyone sees them once as Kubernetes does, and then how petak puts them together.
    setApart(true);
    setTimeout(() => setApart(false), 1500);
  }, 0.55);
  const pods = useMemo(
    () =>
      PODS.map(({ parts, x, y, layer }, i) => (
        <g key={i} class={`${SOLID} ${styles.pod}`} style={{ '--x': x, '--y': y, '--layer': layer, '--i': i % 12 }}>
          <Parts parts={parts} />
        </g>
      )),
    [],
  );
  return (
    <div class={styles.pods} ref={stage}>
      <div class={styles.picture} data-apart={apart || undefined}>
        <svg
          aria-hidden="true"
          class={DRAWING}
          viewBox={[LEFT, TOP, RIGHT - LEFT, BOTTOM - TOP].map((n) => n.toFixed(1)).join(' ')}
        >
          <g class={GROUND}>
            <Parts parts={solid(box(0, 0, WIDTH, DEPTH), 0, SLAB)} />
            <text class={NAME} font-size={44} transform={flat(20, DEPTH - 18, SLAB)}>
              Payment
            </text>
          </g>
          {pods}
        </svg>
        <span
          class={`${LABEL} ${styles.one}`}
          style={placed(START.x + SIDE + FAR / 2, START.y + SIDE + FAR / 2, SLAB + 8 * SIDE + 62)}
        >
          payment <span class={COUNT}>×96</span>
        </span>
        {NAMED.map(([name, column, row]) => (
          <span
            key={name}
            class={`${LABEL} ${styles.each}`}
            style={placed(EDGE + column * STEP + SIDE / 2, EDGE + row * STEP + SIDE / 2, SLAB + SIDE + 26)}
          >
            {name}
          </span>
        ))}
      </div>
      <fieldset class={styles.choice} data-second={!apart || undefined}>
        <legend class="unseen">Show payment as</legend>
        <button type="button" aria-pressed={apart} onClick={() => setApart(true)}>
          What runs
        </button>
        <button type="button" aria-pressed={!apart} onClick={() => setApart(false)}>
          What you see
        </button>
      </fieldset>
    </div>
  );
};
