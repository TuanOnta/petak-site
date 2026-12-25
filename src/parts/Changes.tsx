// When it changed: a small city with one tower for every day. The most recent week stands in front.

import { useMemo, useState } from 'preact/hooks';
import { box, flat, path, project, SLAB, solid } from '../city/iso';
import { DRAWING, GROUND, Parts, SOLID } from '../city/Picture';
import { DAYS, type Day, longDay } from '../company/history';
import { TYPES } from '../company/types';
import { count } from '../company/words';
import { groupOf, teamOf } from '../company/world';
import styles from './Changes.module.css';
import { mayMove, useSeen } from './hooks';
import { Icon } from './Icon';

const STEP = 31;
const SIDE = 22;
const EDGE = 9;
const NAMES = 20;
const WEEKS = 5;
const WIDTH = 7 * STEP + 2 * EDGE - (STEP - SIDE);
const DEPTH = WEEKS * STEP + 2 * EDGE - (STEP - SIDE) + NAMES;
const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const LAST = DAYS.length - 1;

const heightOf = ({ changes }: Day): number => (changes.length === 0 ? 0 : 8 + 15 * changes.length);

const said = ({ ago, changes }: Day): string =>
  `${longDay(ago)}: ${changes.length === 0 ? 'nothing changed' : count(changes.length, 'change')}`;

const at = ({ column, row }: Day) => ({ x: EDGE + column * STEP, y: EDGE + row * STEP });

const [LEFT, RIGHT] = [project(0, DEPTH).x - 2, project(WIDTH, 0).x + 2];
const [TOP, BOTTOM] = [project(0, 0, SLAB + 42).y, project(WIDTH, DEPTH).y + 2];

/** The day before the failure, because that is where the answer is. */
const FIRST = LAST - 1;

export const Changes = () => {
  const [chosen, setChosen] = useState(FIRST);
  const [down, setDown] = useState(false);
  const stage = useSeen<HTMLDivElement>(() => {
    if (!mayMove()) return;
    setDown(true);
    // Two frames, so that the browser has drawn them below the ground before they grow.
    requestAnimationFrame(() => requestAnimationFrame(() => setDown(false)));
  }, 0.4);
  const day = DAYS[chosen];

  const ground = useMemo(
    () => (
      <g class={GROUND}>
        <Parts parts={solid(box(0, 0, WIDTH, DEPTH), 0, SLAB)} />
        {LETTERS.map((letter, column) => (
          <text key={column} class={styles.letter} transform={flat(EDGE + column * STEP + SIDE / 2, DEPTH - 8, SLAB)}>
            {letter}
          </text>
        ))}
      </g>
    ),
    [],
  );

  const move = (event: KeyboardEvent) => {
    const to = {
      ArrowLeft: chosen - 1,
      ArrowRight: chosen + 1,
      ArrowUp: chosen - 7,
      ArrowDown: chosen + 7,
      Home: 0,
      End: LAST,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    setChosen(Math.max(0, Math.min(LAST, to)));
  };

  if (!day) return null;
  return (
    <>
      <div
        ref={stage}
        role="slider"
        tabIndex={0}
        aria-label="Day"
        aria-valuemin={1}
        aria-valuemax={DAYS.length}
        aria-valuenow={chosen + 1}
        aria-valuetext={said(day)}
        class={styles.city}
        data-down={down || undefined}
        onKeyDown={move}
      >
        <svg
          aria-hidden="true"
          class={`${DRAWING} ${styles.drawing}`}
          viewBox={[LEFT, TOP, RIGHT - LEFT, BOTTOM - TOP].map((n) => n.toFixed(1)).join(' ')}
        >
          {ground}
          {DAYS.map((one, i) => {
            const { x, y } = at(one);
            const height = heightOf(one);
            const place = box(x, y, SIDE, SIDE);
            return (
              // biome-ignore lint/a11y/noStaticElementInteractions: the arrow keys do the same
              <g
                key={one.ago}
                class={styles.day}
                data-on={i === chosen || undefined}
                onClick={() => setChosen(i)}
                style={{ '--turn': i }}
              >
                <path class={styles.floor} d={path(place, SLAB, true)} />
                {height > 0 && (
                  <g class={`${SOLID} ${styles.tower}`} data-state={i === chosen ? 'affected' : undefined}>
                    <Parts parts={solid(place, SLAB, height)} />
                  </g>
                )}
                {/* The whole place can be clicked, not only the tower on it. */}
                <path class={styles.area} d={path(box(x - 4, y - 4, STEP, STEP), SLAB, true)} />
              </g>
            );
          })}
        </svg>
      </div>
      <div class={styles.list} aria-live="polite">
        <h3>{longDay(day.ago)}</h3>
        {day.changes.length === 0 ? (
          <p class={styles.none}>Nothing changed on this day.</p>
        ) : (
          <ul>
            {day.changes.map(({ text, time, assets }) => {
              const { type, team } = groupOf(assets[1] ?? assets[0]);
              return (
                <li key={text}>
                  <Icon path={TYPES[type].icon} size={22} />
                  <span class={styles.text}>{text}</span>
                  <span class={styles.team}>{teamOf(team)?.name ?? 'No owner'}</span>
                  <span class={styles.time}>{time}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
};
