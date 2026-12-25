// The way from the phone of a customer to the database, and how petak knows about every step of it.

import { useMemo, useState } from 'preact/hooks';
import { Picture } from '../city/Picture';
import { compose } from '../city/scene';
import { MAPS, mapScene, routeLooks, stepsOf } from '../company/maps';
import { useWidth } from './hooks';
import styles from './Street.module.css';

const WAY = [
  'mobile-edge',
  'mobile-gw',
  'app-api',
  'app',
  'merchant-gw',
  'merchant-api',
  'merchant',
  'payment-api',
  'payment',
  'pg-transactions',
];
const STEPS = stepsOf(WAY);
const scenes = { route: mapScene(MAPS.route), stairs: mapScene(MAPS.stairs) };
/** The long diagonal needs at least this much room. */
const NARROW = 680;

export const Street = () => {
  const [stage, width] = useWidth<HTMLDivElement>(1296);
  const [only, setOnly] = useState<string>();
  const size = width < NARROW ? 'stairs' : 'route';
  const scene = useMemo(() => compose(scenes[size], { width, height: 1200, most: 1 }), [size, width]);
  const looks = useMemo(() => routeLooks(MAPS[size], 'mobile-edge', only), [size, only]);
  return (
    <>
      <div class={styles.map} ref={stage}>
        <Picture
          scene={scene}
          looks={looks}
          title="Two routes lead from mobile-edge to pg-transactions. Each one has nine steps."
        />
      </div>
      <div class={`light ${styles.sheet}`}>
        <h3 id="evidence">How petak knows it</h3>
        <table aria-labelledby="evidence">
          <thead>
            <tr>
              <th scope="col">Caller</th>
              <th scope="col">Calls</th>
              <th scope="col">Over</th>
              <th scope="col">Found in</th>
            </tr>
          </thead>
          <tbody onPointerLeave={() => setOnly(undefined)}>
            {STEPS.map(({ from, to, over, foundIn }) => (
              <tr
                key={from}
                data-on={only === `${from} ${to}` || undefined}
                onPointerEnter={({ pointerType }) => pointerType !== 'touch' && setOnly(`${from} ${to}`)}
                onClick={() => setOnly((old) => (old === `${from} ${to}` ? undefined : `${from} ${to}`))}
              >
                <th scope="row">{from}</th>
                <td>{to}</td>
                <td>{over}</td>
                <td>{foundIn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};
