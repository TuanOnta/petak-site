// A maintenance: everything that will be away at the same time, who is affected, and the message for them.

import { useMemo, useState } from 'preact/hooks';
import { Picture } from '../city/Picture';
import { compose } from '../city/scene';
import { plannedMessage } from '../company/answer';
import { cityLooks, cityScene, mainOf } from '../company/city';
import { impactOf, teamsToCall } from '../company/impact';
import { TYPES } from '../company/types';
import { count, listed } from '../company/words';
import { DISTRICTS, GROUPS, groupOf, homeOf } from '../company/world';
import { Copy } from './Copy';
import { Icon } from './Icon';
import { Names } from './Names';
import styles from './Plan.module.css';

const MOST = 5;

const city = cityScene();
const scene = compose(
  // Here the city stands on paper, so it brings its ground along.
  { ...city, grounds: [{ id: 'plate', x: -34, y: -34, width: 688, depth: 688, z: -14 }, ...city.grounds] },
  { width: 4000, height: 4000, most: 1 },
);

export const Plan = () => {
  const [away, setAway] = useState<readonly string[]>(['redis-session', 'payment-api']);
  const impact = away.length > 0 ? impactOf(...away) : undefined;
  const looks = useMemo(() => {
    const all = cityLooks(impact);
    return { ...all, grounds: new Map([...(all.grounds ?? []), ['plate', 'plate' as const]]) };
  }, [impact]);
  const toggle = (name: string) =>
    setAway((old) => (old.includes(name) ? old.filter((one) => one !== name) : [...old, name].slice(-MOST)));
  const teams = impact ? teamsToCall(impact) : 0;
  const lines = impact ? plannedMessage(impact).split('\n') : [];
  return (
    <div class={styles.plan}>
      <div class={styles.picture}>
        <Picture
          scene={scene}
          looks={looks}
          title={
            impact
              ? `Without ${listed(away)}, ${count(impact.assets, 'asset')} in ${count(teams, 'team')} are affected.`
              : 'The city while nothing is away.'
          }
          nameOf={mainOf}
          onPick={(building) => {
            const name = mainOf(building);
            if (name) toggle(name);
          }}
        />
      </div>
      <div class={styles.side}>
        <ul class={styles.away} aria-label="These will be away">
          {away.map((name) => (
            <li key={name}>
              <Icon path={TYPES[groupOf(name).type].icon} />
              <span>{name}</span>
              <button type="button" aria-label={`Take ${name} out`} onClick={() => toggle(name)}>
                <Icon name="close" size={18} />
              </button>
            </li>
          ))}
          <li class={styles.add}>
            <Icon name="plus" />
            <span aria-hidden="true">{away.length > 0 ? 'Add another one' : 'Choose what will be away'}</span>
            <select
              aria-label="Add something that will be away"
              autocomplete="off"
              value=""
              onChange={({ currentTarget }) => {
                const { value } = currentTarget;
                currentTarget.value = '';
                if (value) toggle(value);
              }}
            >
              <option value="">Choose</option>
              {DISTRICTS.map(({ id, name }) => (
                <optgroup key={id} label={name}>
                  {GROUPS.filter((group) => homeOf(group.name) === id && !away.includes(group.name)).map((group) => (
                    <option key={group.name} value={group.name}>
                      {group.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </li>
        </ul>
        <div class={styles.message} aria-live="polite">
          {impact ? (
            lines.map((line, i) => {
              const [who = '', names] = line.split('): ');
              return (
                <p key={line} class={i < 2 ? styles.first : undefined}>
                  {names === undefined ? (
                    line
                  ) : (
                    <>
                      <strong>{who}):</strong> <Names of={names} />
                    </>
                  )}
                </p>
              );
            })
          ) : (
            <p>Nothing is away, so nobody has to know.</p>
          )}
        </div>
        {impact && <Copy text={plannedMessage(impact)} label="Copy a message for them" class="button solid" />}
      </div>
    </div>
  );
};
