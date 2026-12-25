// Shows a scene. It only draws what the engine worked out, and the style sheet gives it its colours.

import type { ComponentChildren, CSSProperties, TargetedPointerEvent } from 'preact';
import { useMemo, useRef, useState } from 'preact/hooks';
import type { Part } from './iso';
import type { Label } from './labels';
import { beatOf, type LabelLook, type LineLook, type Looks } from './looks';
import styles from './Picture.module.css';
import type { Scene } from './scene';

interface Props {
  readonly scene: Scene;
  readonly looks: Looks;
  /** What the whole picture shows, for people who cannot see it. */
  readonly title: string;
  readonly onPick?: ((id: string) => void) | undefined;
  /** What appears above a building under a hand. */
  readonly nameOf?: ((id: string) => string | undefined) | undefined;
  /** The city builds itself: the ground, then the buildings, then the lines. */
  readonly rise?: boolean;
  readonly class?: string | undefined;
  readonly children?: ComponentChildren;
}

const FLOWS = 4;
const share = (part: number, whole: number): string => `${((part / whole) * 100).toFixed(2)}%`;

/** Nearly every side looks to the left or to the right by the same amount. Only round shapes have others. */
const SIDES: Readonly<Record<number, string | undefined>> = { 15: styles.left, 85: styles.right };

export const Parts = ({ parts }: { parts: readonly Part[] }) => (
  <>
    {parts.map(({ d, face, turn = 0 }) => {
      if (face !== 'side') return <path key={d} d={d} class={face === 'top' ? styles.top : styles.ink} />;
      const side = SIDES[turn];
      return <path key={d} d={d} class={side ?? styles.side} style={side ? undefined : { '--turn': `${turn}%` }} />;
    })}
  </>
);

const Wire = ({ id, d, width, look }: { id: string; d: string; width: number; look: LineLook | undefined }) => {
  const spreads = look?.running && look.step !== undefined;
  return (
    <g
      class={styles.wire}
      data-line={id}
      data-faint={look?.faint}
      data-against={look?.against}
      data-step={look?.step}
      style={{
        '--flow': look?.flow === undefined ? '#fff' : `var(--flow-${look.flow % FLOWS})`,
        '--step': look?.step,
        strokeWidth: width,
      }}
    >
      {spreads && <path d={d} opacity={0.22} />}
      <path
        // A line that starts to carry a failure is another line, so that it lights up from its end to its start.
        key={spreads ? `on ${look.step}` : 'off'}
        d={d}
        pathLength={spreads ? 1 : undefined}
        class={spreads ? `${styles.line} ${styles.spread}` : styles.line}
      />
      {look?.running && <path d={d} class={styles.run} />}
    </g>
  );
};

/** Where a thin line from a label meets it: right above the roof, or at the end that is nearest to that. */
const stemOf = ({ x, y, width, height, roof }: Label) => {
  if (!roof) return undefined;
  const edge = Math.min(14, width / 2);
  return { x1: Math.max(x + edge, Math.min(x + width - edge, roof.x)), y1: y + height, x2: roof.x, y2: roof.y };
};

export const Glyph = ({ d, size = '1.2em' }: { d: string; size?: string | number }) => (
  <svg aria-hidden="true" class={styles.glyph} width={size} height={size} viewBox="0 0 24 24">
    <path d={d} />
  </svg>
);

/** The classes of the engine, for pictures that do not fit into a scene. */
export const { building: SOLID, ground: GROUND, drawing: DRAWING, label: LABEL, count: COUNT, name: NAME } = styles;

interface TagProps {
  readonly look: LabelLook | undefined;
  readonly name: string;
  readonly count: string;
  readonly withIcon: boolean;
  readonly class: string | undefined;
  readonly style: CSSProperties;
  readonly id: string;
  readonly onPick: ((id: string) => void) | undefined;
}

const Tag = ({ look, name, count, withIcon, id, onPick, ...rest }: TagProps) => {
  const inside = (
    <>
      {withIcon && look?.icon && <Glyph d={look.icon} />}
      <span>{name}</span> {count && <span class={styles.count}>{count}</span>}
    </>
  );
  const shared = {
    ...rest,
    'data-id': id,
    'data-look': look?.look ?? 'plain',
    'data-step': look?.step,
    style: { ...rest.style, '--step': look?.step },
  };
  if (!onPick) return <span {...shared}>{inside}</span>;
  return (
    <button
      type="button"
      {...shared}
      aria-label={look?.spoken ?? name}
      aria-pressed={look?.pressed ?? false}
      onClick={() => onPick(id)}
    >
      {inside}
    </button>
  );
};

const idUnder = (target: EventTarget | null): string | undefined =>
  target instanceof Element ? (target.closest('[data-id]')?.getAttribute('data-id') ?? undefined) : undefined;

/** Lifts what is under a hand. It happens on every move, so it changes the element and does not draw anything again. */
const lift = (figure: Element, id: string | undefined) => {
  for (const node of figure.querySelectorAll('[data-hot]')) node.removeAttribute('data-hot');
  if (id)
    for (const node of figure.querySelectorAll(`[data-id="${CSS.escape(id)}"]`)) node.setAttribute('data-hot', '');
};

export const Picture = ({ scene, looks, title, onPick, nameOf, rise = false, children, ...rest }: Props) => {
  const { width, height, style } = scene;
  const [hot, setHot] = useState<string>();
  const pick = useRef(onPick);
  pick.current = onPick;
  const picks = onPick !== undefined;

  const drawing = useMemo(
    () => (
      // The labels and the words next to it say everything, so screen readers skip the drawing.
      <svg aria-hidden="true" class={styles.drawing} viewBox={scene.viewBox}>
        {scene.grounds.map((ground, turn) => (
          <g key={ground.id} class={styles.ground} data-kind={looks.grounds?.get(ground.id)} style={{ '--turn': turn }}>
            <Parts parts={ground.parts} />
            {ground.name.map(({ line, transform }) => (
              <text key={transform} transform={transform} font-size={ground.text} class={styles.name}>
                {line}
              </text>
            ))}
          </g>
        ))}
        <g class={styles.lines}>
          {/* Lines that carry the failure are drawn last, so nothing covers them. */}
          {[...scene.lines]
            .sort((a, b) => Number(looks.lines?.get(a.id)?.running ?? 0) - Number(looks.lines?.get(b.id)?.running ?? 0))
            .map((line) => (
              <Wire key={line.id} {...line} look={looks.lines?.get(line.id)} />
            ))}
        </g>
        {scene.buildings
          .filter(({ id }) => looks.buildings?.get(id)?.starts)
          .map(({ id, floor, size }) => (
            // A circle on the ground is an ellipse in the picture.
            <ellipse
              key={`ring ${id}`}
              class={styles.ring}
              cx={floor.x}
              cy={floor.y}
              rx={size * 1.9 * Math.SQRT2 * 0.866}
              ry={size * 1.9 * Math.SQRT2 * 0.5}
            />
          ))}
        {scene.buildings.map(({ id, parts, icon }, turn) => {
          const look = looks.buildings?.get(id);
          return (
            // biome-ignore lint/a11y/noStaticElementInteractions: whatever can be picked here has a real control as well
            <g
              key={id}
              class={styles.building}
              data-id={id}
              data-pick={picks || undefined}
              data-state={look?.state}
              data-step={look?.step}
              data-hop={look?.hop}
              style={{ '--turn': turn, '--step': look?.step ?? look?.hop }}
              onClick={picks ? () => pick.current?.(id) : undefined}
            >
              <Parts parts={parts} />
              {icon && <path d={icon.d} transform={icon.transform} class={`${styles.ink} ${styles.icon}`} />}
            </g>
          );
        })}
      </svg>
    ),
    [scene, looks, picks],
  );

  const hover = picks && {
    onPointerOver: ({ target, currentTarget, pointerType }: TargetedPointerEvent<HTMLElement>) => {
      if (pointerType === 'touch') return;
      const id = idUnder(target);
      lift(currentTarget, id);
      setHot(id);
    },
    onPointerLeave: ({ currentTarget }: TargetedPointerEvent<HTMLElement>) => {
      lift(currentTarget, undefined);
      setHot(undefined);
    },
  };
  const under = nameOf && hot ? scene.buildings.find((building) => building.id === hot) : undefined;
  const tip = under && nameOf?.(under.id);
  // People read from the top left to the bottom right, and so does the Tab key.
  const ordered = [...scene.labels].sort((a, b) => Math.round(a.y / 48) - Math.round(b.y / 48) || a.x - b.x);

  return (
    <figure
      {...rest}
      {...hover}
      class={[styles.picture, rise && styles.rise, rest.class].filter(Boolean).join(' ')}
      aria-label={title}
      style={{
        '--w': width,
        '--h': height,
        '--beat': `${beatOf(looks)}ms`,
        '--gap': `${Math.min(45, Math.round(520 / Math.max(1, scene.buildings.length)))}ms`,
        '--all': scene.buildings.length,
        '--font': `${style.font}px`,
        // A little more than exact, so that a picture in its full size never gets the smaller one by rounding.
        '--fluid': `${((style.font / width) * 100 + 0.01).toFixed(3)}cqw`,
      }}
    >
      {drawing}
      {scene.labels.some((label) => label.roof) && (
        <svg aria-hidden="true" class={styles.stems} viewBox={`0 0 ${width} ${height}`}>
          {scene.labels.map((label) => {
            const stem = stemOf(label);
            return (
              stem && (
                <g key={label.id}>
                  <line {...stem} />
                  <circle cx={stem.x2} cy={stem.y2} r={3.5} />
                </g>
              )
            );
          })}
        </svg>
      )}
      {ordered.map((label) => (
        <Tag
          key={label.id}
          id={label.id}
          look={looks.labels?.get(label.id)}
          name={label.name}
          count={label.count}
          withIcon={style.icon > 0}
          onPick={onPick}
          class={`${styles.label} ${style.icon > 0 ? '' : styles.small}`}
          style={{ left: share(label.x + label.width / 2, width), top: share(label.y, height) }}
        />
      ))}
      {scene.signs.map(({ id, x, y, aside }, turn) => {
        const look = looks.labels?.get(id);
        return (
          <Tag
            key={id}
            id={id}
            look={look}
            name={look?.name ?? id}
            count={look?.count ?? ''}
            withIcon
            onPick={undefined}
            class={`${styles.label} ${styles.sign}`}
            style={{ left: share(x, width), top: share(y, height), '--turn': turn, '--aside': aside }}
          />
        );
      })}
      {under && tip && (
        <span class={styles.tip} style={{ left: share(under.roof.x, width), top: share(under.roof.y, height) }}>
          {tip}
        </span>
      )}
      {children}
    </figure>
  );
};
