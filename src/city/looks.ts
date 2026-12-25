// How the parts of a scene look right now: what failed, what is affected, and in which order it happened.

/** One step is at most this long, and all of them together must not keep anyone waiting. */
const LONGEST_BEAT = 80;
const ALL_BEATS = 420;

export interface BuildingLook {
  readonly state: 'normal' | 'affected' | 'failed' | 'faint';
  /** Its colour changes after so many steps. */
  readonly step?: number | undefined;
  /** It hops once, after so many others. */
  readonly hop?: number | undefined;
  /** A ring runs away from it once, because this is where the failure starts. */
  readonly starts?: boolean | undefined;
}

export interface LineLook {
  /** The colour of its journey. Without one, it is white. */
  readonly flow?: number | undefined;
  /** Dashes run along it. */
  readonly running?: boolean;
  /** They run from its end to its start, because a failure travels from what fails to whoever calls it. */
  readonly against?: boolean;
  /** It is not part of the answer, so it steps back. */
  readonly faint?: boolean;
  readonly step?: number | undefined;
}

export interface LabelLook {
  readonly look: 'plain' | 'affected' | 'failed' | 'nobody' | 'faint';
  /** The `d` of the icon, on a grid of 24 x 24. */
  readonly icon?: string | undefined;
  readonly name?: string | undefined;
  readonly count?: string | undefined;
  /** What a screen reader says, when the label is a button. */
  readonly spoken?: string | undefined;
  readonly pressed?: boolean | undefined;
  readonly step?: number | undefined;
}

export interface Looks {
  readonly grounds?: ReadonlyMap<string, 'chosen' | 'nobody' | 'plate' | undefined> | undefined;
  readonly buildings?: ReadonlyMap<string, BuildingLook>;
  readonly lines?: ReadonlyMap<string, LineLook>;
  readonly labels?: ReadonlyMap<string, LabelLook>;
}

/** How long one step takes, in milliseconds. */
export const beatOf = ({ buildings }: Looks): number => {
  const steps = [...(buildings?.values() ?? [])].map((look) => look.step ?? 0);
  return Math.round(Math.min(LONGEST_BEAT, ALL_BEATS / Math.max(1, ...steps)));
};
