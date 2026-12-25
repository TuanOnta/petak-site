// The city at the top of the page. Pick anything, and see who is affected when it fails.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Picture } from '../city/Picture';
import { compose } from '../city/scene';
import { cityLooks, cityScene, mainOf } from '../company/city';
import { impactOf, teamsToCall } from '../company/impact';
import { count, listed } from '../company/words';
import { DISTRICTS, GROUPS, homeOf, teamOf } from '../company/world';
import styles from './City.module.css';
import { Icon } from './Icon';

/** The first failure starts by itself, so that everyone sees what this is about. */
const FIRST = 'legacy-fraud-vm';

/** A number and its word stay on one line. */
const together = (text: string): string => text.replace(' ', '\u00a0');

const scene = compose(cityScene(), { width: 4000, height: 4000, most: 1 });

const choices = DISTRICTS.map(({ id, name }) => ({
  id,
  name,
  groups: GROUPS.filter((group) => homeOf(group.name) === id).map((group) => group.name),
}));

const CHOICE = 'what-fails';

/** What somebody has chosen before the script of this part was there. Preact puts the first choice back when it starts. */
const chosenBefore = (): string => {
  if (typeof document === 'undefined') return FIRST;
  const choice = document.getElementById(CHOICE);
  return choice instanceof HTMLSelectElement ? choice.value : FIRST;
};

export const City = () => {
  const [failing, setFailing] = useState(FIRST);
  // The way in is only shown once. From the first choice on, the colours change at once.
  const [isNew, setIsNew] = useState(true);
  const impact = impactOf(failing);
  const looks = useMemo(() => cityLooks(impact), [impact]);
  const fail = (name: string) => {
    setIsNew(false);
    setFailing(name);
  };
  const early = useRef<string | undefined>(undefined);
  early.current ??= chosenBefore();
  useEffect(() => {
    if (early.current && early.current !== FIRST) fail(early.current);
  }, []);
  const teams = teamsToCall(impact);
  const owners = impact.teams.flatMap((one) => teamOf(one.team)?.name ?? []);
  return (
    <>
      <Picture
        scene={scene}
        looks={looks}
        title={`A small company as a city. ${failing} has failed, and ${count(impact.assets, 'asset')} ${impact.assets === 1 ? 'is' : 'are'} affected.`}
        rise={isNew}
        class={`${styles.city} ${isNew ? styles.first : ''}`}
        nameOf={mainOf}
        onPick={(building) => {
          const name = mainOf(building);
          if (name) fail(name);
        }}
      />
      <div class={styles.answer}>
        <p class={styles.sentence}>
          If{' '}
          <span class={styles.pick}>
            {/* As wide as its text, which a select is not on its own. */}
            <span aria-hidden="true">{failing}</span>
            <Icon name="down" size={22} />
            <select
              id={CHOICE}
              aria-label="What fails"
              autocomplete="off"
              value={failing}
              onChange={(event) => fail(event.currentTarget.value)}
            >
              {choices.map(({ id, name, groups }) => (
                <optgroup key={id} label={name}>
                  {groups.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </span>{' '}
          fails,{' '}
          <span aria-live="polite">
            {impact.assets === 0 ? (
              'nothing else is affected.'
            ) : (
              <>
                <em>{count(impact.assets, 'asset')}</em> in {together(count(teams, 'team'))}{' '}
                {impact.assets === 1 ? 'is' : 'are'} affected. Call {listed(owners)}.
              </>
            )}
          </span>
        </p>
      </div>
    </>
  );
};
