// The name of petak, written on five plots of land.

import { box, flat, project, SLAB, solid } from '../city/iso';
import { measure } from '../city/labels';
import { DRAWING, GROUND, NAME, Parts } from '../city/Picture';

const PLOT = 150;
const STEP = 163;
const TEXT = 146;
/** Between the letters that reach up and the one that reaches down, this looks like the middle. */
const BASE = 117;
const LETTERS = [...'petak'];

const [left, right] = [project(0, PLOT).x, project(PLOT, 0).x + project(1, -1).x * STEP * (LETTERS.length - 1)];
const [top, bottom] = [project(0, 0, SLAB).y, project(PLOT, PLOT).y];

export const Word = () => (
  <svg
    aria-hidden="true"
    class={DRAWING}
    viewBox={[left - 2, top - 2, right - left + 4, bottom - top + 4].map((n) => n.toFixed(1)).join(' ')}
  >
    {LETTERS.map((letter, i) => {
      // One step to the right on the screen is one step along x and one back along y.
      const [x, y] = [i * STEP, -i * STEP];
      return (
        <g key={letter} class={GROUND}>
          <Parts parts={solid(box(x, y, PLOT, PLOT), 0, SLAB)} />
          <text
            class={NAME}
            font-size={TEXT}
            transform={flat(x + (PLOT - measure(letter, TEXT, true)) / 2, y + BASE, SLAB)}
          >
            {letter}
          </text>
        </g>
      );
    })}
  </svg>
);
