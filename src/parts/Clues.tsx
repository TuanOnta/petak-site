// What Kubernetes cannot tell, petak asks. Every answer connects one more plot to the town. This is the invented shop of
// `petak seed shop`, where nobody has said yet which application calls which.

import { useMemo, useState } from 'preact/hooks';
import type { BuildingLook, LineLook } from '../city/looks';
import { Picture } from '../city/Picture';
import { compose, type SceneInput } from '../city/scene';
import { type AssetType, TYPES } from '../company/types';
import styles from './Clues.module.css';
import { Icon } from './Icon';

const PLOT = 92;
const STEP = 178;
const SIZE = 52;

/** Name, type, and its place in the town. */
const PLOTS: readonly (readonly [string, AssetType, number, number])[] = [
  ['cart', 'workload', 0, 0],
  ['cart-redis', 'cache', 1, 0],
  ['mailer', 'workload', 2, 0],
  ['storefront', 'workload', 0, 1],
  ['catalog', 'workload', 1, 1],
  ['elasticsearch', 'database', 2, 1],
  ['checkout', 'workload', 0, 2],
  ['payment', 'workload', 1, 2],
  ['kafka', 'queue', 2, 2],
  ['checkout-postgresql', 'database', 0, 3],
  ['stock', 'workload', 1, 3],
  ['postgresql', 'database', 2, 3],
];

/** Somebody has already said this. */
const KNOWN = ['storefront cart', 'storefront catalog', 'storefront checkout'];

interface Question {
  readonly name: string;
  /** What it may call, and why petak thinks so. Without any, it may call nothing. */
  readonly clues: readonly (readonly [string, string])[];
}

const QUESTIONS: readonly Question[] = [
  {
    name: 'checkout',
    clues: [
      ['payment', 'Network policy payment-in allows it'],
      ['checkout-postgresql', 'Named after checkout'],
    ],
  },
  { name: 'cart', clues: [['cart-redis', 'Named after cart']] },
  { name: 'catalog', clues: [['elasticsearch', 'Network policy allow-catalog allows it']] },
  { name: 'payment', clues: [['kafka', 'Network policy producers allows it']] },
  { name: 'stock', clues: [['postgresql', 'The only PostgreSQL in warehouse-prod']] },
  { name: 'mailer', clues: [] },
];

const middle = (name: string) => {
  const [, , column = 0, row = 0] = PLOTS.find(([one]) => one === name) ?? [];
  return { x: column * STEP + PLOT / 2, y: row * STEP + PLOT / 2 };
};

const LINES = [...KNOWN, ...QUESTIONS.flatMap(({ name, clues }) => clues.map(([other]) => `${name} ${other}`))];

const input: SceneInput = {
  grounds: PLOTS.map(([name, , column, row]) => ({
    id: name,
    x: column * STEP,
    y: row * STEP,
    width: PLOT,
    depth: PLOT,
  })),
  lines: LINES.map((id) => ({ id, width: 6, points: id.split(' ').map(middle) })),
  buildings: PLOTS.map(([name, type, column, row]) => ({
    id: name,
    shape: TYPES[type].shape,
    icon: TYPES[type].icon,
    size: SIZE,
    x: column * STEP + (PLOT - SIZE) / 2,
    y: row * STEP + (PLOT - SIZE) / 2,
    height: 34,
  })),
  signs: PLOTS.map(([name, , column, row]) => ({
    id: name,
    x: column * STEP + PLOT,
    y: row * STEP + PLOT,
    // The longest name would cover the building next to it.
    aside: name === 'checkout-postgresql' ? '-16%' : undefined,
  })),
};
const scene = compose(input, { width: 640, height: 700, most: 1 });
/** Software is what can call something. A database only is called. */
const SOFTWARE = QUESTIONS.length + 1;

export const Clues = () => {
  const [said, setSaid] = useState<readonly string[]>([]);
  const known = 1 + QUESTIONS.filter(({ name }) => said.some((one) => one.split(' ')[0] === name)).length;
  const looks = useMemo(() => {
    const lit = new Set([...KNOWN, ...said].flatMap((one) => one.split(' ')));
    return {
      buildings: new Map(
        PLOTS.map(([name]): [string, BuildingLook] => [name, { state: lit.has(name) ? 'normal' : 'faint' }]),
      ),
      lines: new Map(
        LINES.filter((id) => KNOWN.includes(id) || said.includes(id)).map((id): [string, LineLook] => [
          id,
          { flow: 0, running: true, step: 0 },
        ]),
      ),
      labels: new Map(
        PLOTS.map(([name]) => [name, { look: lit.has(name) ? ('plain' as const) : ('faint' as const), name }]),
      ),
    };
  }, [said]);
  // Only what somebody has said is a line. The others are not drawn at all.
  const drawn = useMemo(() => ({ ...scene, lines: scene.lines.filter(({ id }) => looks.lines.has(id)) }), [looks]);
  const toggle = (what: string) =>
    setSaid((old) => (old.includes(what) ? old.filter((one) => one !== what) : [...old, what]));
  return (
    <>
      <div class={styles.picture}>
        <Picture
          scene={drawn}
          looks={looks}
          title={`A small town. petak knows what ${known} of ${SOFTWARE} applications call.`}
        />
      </div>
      <div class={`light ${styles.sheet}`}>
        <p class={styles.known} aria-live="polite">
          {known === SOFTWARE ? 'petak knows what all seven of them call' : `Known for ${known} of ${SOFTWARE}`}
          <span class={styles.bar} style={{ '--share': known / SOFTWARE }} />
        </p>
        <ul>
          {QUESTIONS.map(({ name, clues }) => (
            <li key={name}>
              <p>
                <strong>{name}</strong> calls
              </p>
              <ul>
                {clues.map(([other, why]) => {
                  const what = `${name} ${other}`;
                  const on = said.includes(what);
                  return (
                    <li key={other}>
                      <button type="button" aria-pressed={on} onClick={() => toggle(what)}>
                        <Icon name={on ? 'check' : 'plus'} size={18} />
                        {other}
                      </button>
                      <span>{why}</span>
                    </li>
                  );
                })}
                {clues.length === 0 && (
                  <li>
                    <button type="button" aria-pressed={said.includes(name)} onClick={() => toggle(name)}>
                      <Icon name={said.includes(name) ? 'check' : 'plus'} size={18} />
                      Nothing
                    </button>
                    <span>That is an answer too</span>
                  </li>
                )}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
};
