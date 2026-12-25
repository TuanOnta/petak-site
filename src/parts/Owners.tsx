// Three old servers that nobody owns. Whoever gets an owner turns from red to violet.

import { useMemo, useState } from 'preact/hooks';
import { Picture } from '../city/Picture';
import { compose, type SceneInput } from '../city/scene';
import { impactOf } from '../company/impact';
import { TYPES } from '../company/types';
import { capital, number, spelled } from '../company/words';
import { callersOf, homeOf, TEAMS } from '../company/world';
import { Icon } from './Icon';
import styles from './Owners.module.css';

/** The ones that hold up the most come first. */
const SERVERS = ['legacy-report-vm', 'legacy-fraud-vm', 'legacy-batch-vm'].map((name) => {
  const [caller = ''] = callersOf(name);
  // Only one application calls it, so that team is the best guess. Whether it is right is up to a person.
  return { name, holds: impactOf(name).assets, clue: `Only ${caller} calls it`, team: homeOf(caller) };
});

const input: SceneInput = {
  grounds: [{ id: 'nobody', x: 0, y: 0, width: 330, depth: 186 }],
  lines: [],
  buildings: SERVERS.map(({ name, holds }, i) => ({
    id: name,
    shape: TYPES.server.shape,
    icon: TYPES.server.icon,
    size: 78,
    x: 24 + i * 102,
    y: 24,
    height: 34 + holds / 5.2,
  })),
  labels: SERVERS.map(({ name }) => ({ building: name, name, count: '' })),
};
const scene = compose(input, { width: 640, height: 640, most: 1.42, lift: 38 });

export const Owners = () => {
  const [chosen, setChosen] = useState<Readonly<Record<string, string>>>(() =>
    Object.fromEntries(SERVERS.map(({ name, team }) => [name, team])),
  );
  const [owned, setOwned] = useState<readonly string[]>([]);
  const left = SERVERS.length - owned.length;
  const looks = useMemo(
    () => ({
      grounds: new Map(left > 0 ? [['nobody', 'nobody' as const]] : []),
      buildings: new Map(
        SERVERS.map(({ name }) => {
          const turn = owned.indexOf(name);
          return [name, turn < 0 ? { state: 'failed' as const } : { state: 'normal' as const, hop: 0 }];
        }),
      ),
      labels: new Map(
        SERVERS.map(({ name }) => [
          name,
          { look: owned.includes(name) ? ('plain' as const) : ('nobody' as const), icon: TYPES.server.icon },
        ]),
      ),
    }),
    [owned, left],
  );
  const heading =
    left === 0
      ? 'Every server has an owner'
      : `${capital(spelled(left))} old ${left === 1 ? 'server belongs' : 'servers belong'} to nobody`;
  return (
    <div class={styles.owners} data-left={left}>
      <div class={styles.words}>
        <h2 id="owners" aria-live="polite">
          {heading}
        </h2>
        <p class="lead">
          {left > 0
            ? 'Red means that somebody has to look at it. There is only one of each, and hundreds of assets rely on them. petak finds a clue, and the decision is yours.'
            : 'Now there is somebody to call for each of them. What you decide stays, whatever a cluster or a file says later.'}
        </p>
      </div>
      <div class={styles.picture}>
        <Picture scene={scene} looks={looks} title={heading} />
      </div>
      <ul class={`light ${styles.rows}`}>
        {SERVERS.map(({ name, holds, clue }) => {
          const done = owned.includes(name);
          return (
            <li key={name} data-done={done || undefined}>
              <Icon path={TYPES.server.icon} size={24} />
              <p class={styles.name}>
                <strong>{name}</strong>
                <span>holds up {number(holds)} assets</span>
              </p>
              <p class={styles.clue}>{clue}</p>
              <span class={styles.choose}>
                <select
                  aria-label={`Owner of ${name}`}
                  autocomplete="off"
                  value={chosen[name]}
                  disabled={done}
                  onChange={({ currentTarget }) => {
                    const { value } = currentTarget;
                    setChosen((old) => ({ ...old, [name]: value }));
                  }}
                >
                  {TEAMS.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={done ? `Take ${name} back` : `Assign ${name}`}
                  onClick={() => setOwned((old) => (done ? old.filter((one) => one !== name) : [...old, name]))}
                >
                  {done ? 'Undo' : 'Assign'}
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
