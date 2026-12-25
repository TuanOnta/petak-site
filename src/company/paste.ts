// What people paste from an alert, a log, or a terminal, and which name is in it. These are the rules of
// `petak-core/src/paste.rs`. The demo company has every name only once, so the parts that tell equal names apart are
// not needed here.

import { GROUPS, groupOf, isGroup, teamOf } from './world';
import world from './world.json';

/** Nobody has so many names in one line, and every one of them is looked for. */
const MOST_NAMES = 60;
/** A text with more words than this is a sentence, and not a name with a mistake in it. */
const MOST_WORDS = 8;

/** The same change that petak makes to a name before it searches for it. */
const searchForm = (name: string): string => name.replace(/[-_./]/g, ' ').toLowerCase();
const searchWords = (typed: string): string[] => searchForm(typed).split(/\s+/).filter(Boolean);

const NAMES = GROUPS.map(({ name }) => ({ name, form: searchForm(name) }));
const BY_FORM = new Map(NAMES.map(({ name, form }) => [form, name]));

/** "Internal tools" runs in the namespace `internal-tools-prod`. */
const namespaceOf = (name: string): string | undefined => {
  const team = teamOf(groupOf(name).team);
  return team && `${team.name.toLowerCase().replaceAll(' ', '-')}-prod`;
};

/** These numbers and names are kept free for examples, so they never lead to anybody. */
const ADDRESSES = new Map(
  world.groups.flatMap(({ name, type }, number): [string, string][] => {
    if (type === 'load-balancer') return [[`203.0.113.${number + 10}`, name]];
    if (type === 'ingress') return [[`${name.replace(/^ing-/, '')}.example`, name]];
    return type === 'server' ? [[`192.0.2.${number + 10}`, name]] : [];
  }),
);

/** What `pod`, `svc`, or `deployment.apps` says about the name that belongs to it: it is a kind, and no name. */
const KINDS =
  /^(po|pods?|rs|replicasets?|containers?|cj|cronjobs?|deploy|deployments?|ds|daemonsets?|gateways?|httproutes?|ing|ingress(es)?|jobs?|no|nodes?|persistentvolumeclaims?|pvc|services?|svc|statefulsets?|sts)$/;
const isKind = (word: string): boolean => KINDS.test((word.split('.')[0] ?? '').toLowerCase());
const isPlace = (word: string): boolean => /^(namespaces?|exported_namespace|ns)$/.test(word);
const isCluster = (word: string): boolean => /(^|_)cluster(_name)*$/.test(word);
/** Labels of an alert that say how it was found, and not what it is about. */
const isAboutTheAlert = (key: string): boolean =>
  /^(alertname|container|container_id|endpoint|image|image_id|job|phase|prometheus|reason|severity|uid)$/.test(key);

/** Whether Kubernetes made up this last part of a name: `x2x9k`, `7d9f8b6c5d`, `29384750`, or the `0` of a StatefulSet. */
const isMadeUp = (part: string): boolean =>
  /^\d+$/.test(part) ||
  // There is no vowel in it, so that it never makes a word.
  (/^[bcdfghjklmnpqrstvwxz2456789]{4,10}$/.test(part) && (part.length > 4 || /\d/.test(part)));

/** The name itself, and then without the one or two parts that Kubernetes adds for every pod. */
const withOwners = (name: string): string[] => {
  const names = [name];
  for (let rest = name, i = 0; i < 2; i++) {
    const cut = rest.lastIndexOf('-');
    if (cut <= 0 || !isMadeUp(rest.slice(cut + 1))) break;
    rest = rest.slice(0, cut);
    names.push(rest);
  }
  return names;
};

/** The names that one part between slashes can mean: `payment-api.payment-prod.svc.cluster.local:8080`. */
const namesIn = (part: string): string[] => {
  const host = part.split(':')[0] ?? '';
  const [first = '', second, ...rest] = host.split('.');
  if (second === undefined) return withOwners(host);
  // `pg-0.pg.data.svc`: a pod, and then the Service in front of it.
  return [host, ...withOwners(first), ...(rest.slice(1).includes('svc') ? withOwners(second) : [])];
};

interface Word {
  readonly text: string;
  /** In `pod="payment-0"` and in `pod: payment-0`, `payment-0` belongs to the key `pod`. */
  readonly key: string | undefined;
  /** It is such a key itself, and so the name of nothing. */
  isLabel: boolean;
}

const wordsOf = (text: string): Word[] => {
  const found: Word[] = [];
  let isKey = false;
  for (const piece of text.match(/[^\s"'`=,;|<>()[\]{}]*(?:[\s"'`=,;|<>()[\]{}]|$)/g) ?? []) {
    const body = piece.replace(/[\s"'`=,;|<>()[\]{}]$/, '');
    const word = body.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    const last = found.at(-1);
    if (!word) {
      isKey ||= body.includes(':');
    } else {
      const key = isKey ? last?.text.toLowerCase() : undefined;
      // `pod: payment-0`. Any other word in front of a colon can be the name of something that has a problem.
      if (key && last) last.isLabel ||= isKind(key) || isPlace(key) || isCluster(key) || isAboutTheAlert(key);
      found.push({ text: word, key, isLabel: false });
      isKey = body.endsWith(':');
    }
    // Not in `https://shop.example/cart?id=1`.
    const now = found.at(-1);
    if (piece.endsWith('=') && now && /^[\p{L}\p{N}_]+$/u.test(now.text)) {
      isKey = true;
      now.isLabel = true;
    }
  }
  return found;
};

interface Pasted {
  /** What the text talks about, the clearest first. Of each one, the first name that exists is meant. */
  readonly mentions: readonly (readonly string[])[];
  /** Every part that could be a namespace. */
  readonly parts: ReadonlySet<string>;
  /** Whether the text says in which namespace the name is, even if petak does not know that one. */
  readonly saysWhere: boolean;
  /** Everything that could be a host name or an IP address, without the port. */
  readonly hosts: readonly string[];
}

const parse = (text: string): Pasted => {
  const parts = new Set<string>();
  const hosts: string[] = [];
  const clear: string[][] = [];
  const plain: string[][] = [];
  let saysWhere = false;
  for (const { text: word, key, isLabel } of wordsOf(text)) {
    if (isLabel || (key && (isAboutTheAlert(key) || isCluster(key)))) continue;
    if (key && isPlace(key)) {
      saysWhere = true;
      parts.add(word.toLowerCase());
      continue;
    }
    // Of an address only the host is a name. What comes before an `@` is a login.
    const [, afterScheme] = word.split('://', 2);
    const isAddress = word.includes('://');
    const path = ((isAddress ? afterScheme?.split(/[/?#]/)[0] : word) ?? '').split('@').at(-1) ?? '';
    const host = (path.split('/')[0] ?? '').split(':')[0] ?? '';
    if (host.includes('.')) hosts.push(host.toLowerCase());
    const segments = path.split('/').filter(Boolean);
    const names: string[] = [];
    // The last part is the name, and the ones before it say where: `payment-prod/pod/payment-0`.
    for (let place = segments.length - 1; place >= 0; place--) {
      const segment = segments[place] ?? '';
      const before = segments[place - 1];
      if (segments.length > 1 && (isKind(segment) || isPlace(segment.toLowerCase()))) continue;
      for (const part of segment.split(/[.:]/)) if (part) parts.add(part.toLowerCase());
      if (before && isPlace(before.toLowerCase())) {
        saysWhere = true;
        continue;
      }
      saysWhere ||= names.length > 0 || segment.includes('.svc');
      for (const name of namesIn(segment).map(searchForm)) if (name.trim() && !names.includes(name)) names.push(name);
    }
    if (names.length > 0) (isAddress || /[-./:_@]/.test(word) ? clear : plain).push(names);
  }
  const mentions: string[][] = [];
  let left = MOST_NAMES;
  for (const names of [...clear, ...plain]) {
    if (left < names.length) break;
    if (mentions.some((other) => other.join() === names.join())) continue;
    left -= names.length;
    mentions.push(names);
  }
  return { mentions, parts, saysWhere, hosts };
};

/** How many letters are wrong, missing, or too many, or have changed places. */
const mistakes = (typed: string, name: string): number => {
  let before: number[] = [];
  let last = Array.from({ length: name.length + 1 }, (_, i) => i);
  for (let i = 0; i < typed.length; i++) {
    const row = [i + 1];
    for (let j = 0; j < name.length; j++) {
      const same = typed[i] === name[j] ? 0 : 1;
      let cost = Math.min((last[j] ?? 0) + same, (last[j + 1] ?? 0) + 1, (row[j] ?? 0) + 1);
      if (i > 0 && j > 0 && typed[i - 1] === name[j] && typed[i] === name[j - 1]) {
        cost = Math.min(cost, (before[j - 1] ?? 0) + 1);
      }
      row.push(cost);
    }
    before = last;
    last = row;
  }
  return last.at(-1) ?? 0;
};

/** How many mistakes someone made who meant this name. `undefined` when they meant something else. */
const mistakesIn = (words: readonly string[], form: string): number | undefined => {
  let sum = 0;
  for (const word of words) {
    // Short words are too much alike.
    const most = word.length <= 3 ? 0 : word.length <= 7 ? 1 : 2;
    const best = Math.min(
      ...form.split(' ').map((part) => Math.min(mistakes(word, part), mistakes(word, part.slice(0, word.length)))),
    );
    if (best > most) return undefined;
    sum += best;
  }
  return sum;
};

/** The names that are nearly what someone typed, the most alike first. */
const similar = (typed: string): string[] => {
  const words = searchWords(typed);
  if (words.length === 0 || words.length > MOST_WORDS) return [];
  return NAMES.flatMap(({ name, form }) => {
    const wrong = mistakesIn(words, form);
    return wrong === undefined ? [] : [{ name, wrong }];
  })
    .sort((a, b) => a.wrong - b.wrong || a.name.length - b.name.length || (a.name < b.name ? -1 : 1))
    .map(({ name }) => name);
};

export interface Read {
  /** The one asset that the text can only mean. */
  readonly only?: string;
  /** All assets that it names, when there are several. */
  readonly several: readonly string[];
  /** When it names none: what somebody may have meant. */
  readonly near: readonly string[];
}

/** Finds out which asset a text is about. A guess in the middle of an incident is worse than no answer. */
export const read = (text: string): Read => {
  const none = { several: [], near: [] };
  const same = BY_FORM.get(searchForm(text.trim()));
  if (same) return { only: same, ...none };

  const { mentions, parts, saysWhere, hosts } = parse(text);
  const reached = new Set(hosts.flatMap((host) => ADDRESSES.get(host) ?? []));
  const [first] = reached;
  if (first && reached.size === 1) return { only: first, ...none };

  // The text may also say where: `staging/payment` is not the one in production.
  const places = new Set(NAMES.flatMap(({ name }) => namespaceOf(name) ?? []).filter((place) => parts.has(place)));
  const isThere = (name: string): boolean => {
    const place = namespaceOf(name);
    return place === undefined || (places.size === 0 ? !saysWhere : places.has(place));
  };
  const named = mentions.flatMap(
    (names) => names.map((form) => BY_FORM.get(form)).find((name) => name && isGroup(name)) ?? [],
  );
  const groups = [...new Set(named)];
  const [one] = groups;
  if (one && groups.length === 1 && isThere(one)) return { only: one, ...none };
  if (groups.length > 1) return { several: groups, near: [] };

  const words = searchWords(text);
  const near = words.length > 0 ? NAMES.filter(({ form }) => words.every((word) => form.includes(word))) : [];
  return { several: [], near: near.length > 0 ? near.map(({ name }) => name) : similar(text) };
};
