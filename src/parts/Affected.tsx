// The map of one team. Pick a building, and everything that needs it turns yellow.

import { useMemo, useState } from 'preact/hooks';
import { Picture } from '../city/Picture';
import { compose } from '../city/scene';
import { whoToCall } from '../company/answer';
import { type Impact, impactOf } from '../company/impact';
import { impactLooks, MAPS, mapScene, outside } from '../company/maps';
import { count, number } from '../company/words';
import styles from './Affected.module.css';
import { Copy } from './Copy';
import { useWidth } from './hooks';
import { Names } from './Names';

const FIRST = 'legacy-fraud-vm';
/** A map with 18 names needs at least this much room. */
const NARROW = 680;

const scenes = { payment: mapScene(MAPS.payment), small: mapScene(MAPS.small) };

/** What a failure does. Sometimes nothing yellow is on the map, because all of it belongs to other teams. */
const effect = (impact: Impact, off: number): string => {
  const all = impact.groups.length;
  if (all === 0) return 'Nothing that petak knows of calls it. Only the people who use it would notice.';
  if (off === 0) return 'Everything in yellow is affected.';
  if (off < all) {
    return `Everything in yellow is affected, plus ${count(off, 'more group')} in teams that are not on this map.`;
  }
  return off === 1
    ? 'One group is affected, and it is not on this map.'
    : `${number(off)} groups are affected, and none of them is on this map.`;
};

export const Affected = () => {
  const [failing, setFailing] = useState(FIRST);
  const [stage, width] = useWidth<HTMLDivElement>(1110);
  const size = width < NARROW ? 'small' : 'payment';
  const map = MAPS[size];
  const impact = impactOf(failing);
  const scene = useMemo(() => compose(scenes[size], { width, height: 840, most: 1.1 }), [size, width]);
  const looks = useMemo(() => impactLooks(map, impact), [map, impact]);
  const [first = '', ...calls] = whoToCall(impact).split('\n');
  return (
    <>
      <div class={styles.map} ref={stage}>
        <Picture
          scene={scene}
          looks={looks}
          title={`The Payment team and what it touches. ${failing} has failed.`}
          onPick={setFailing}
        />
      </div>
      <div aria-live="polite" class={styles.says}>
        <h3>
          <em>{failing}</em>{' '}
          {impact.assets > 0 ? `is holding up ${count(impact.assets, 'asset')}` : 'holds up nothing else'}
        </h3>
        <p>{effect(impact, outside(map, impact))}</p>
      </div>
      <div class={`light ${styles.message}`}>
        <p class={styles.first}>{impact.assets > 0 ? first : 'Nobody else has to know.'}</p>
        {calls.length > 0 && (
          <ul>
            {calls.map((line) => {
              const [team = '', names = ''] = line.split(': ');
              return (
                <li key={team}>
                  <strong>{team}:</strong> <Names of={names} />
                </li>
              );
            })}
          </ul>
        )}
        {impact.assets > 0 && <Copy text={whoToCall(impact)} label="Copy who to call" class="button solid" />}
      </div>
    </>
  );
};
