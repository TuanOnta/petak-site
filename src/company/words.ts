// Numbers and lists, the way the petak app writes them.

const NUMBER = new Intl.NumberFormat('en-US');

export const number = (n: number): string => NUMBER.format(n);

/** "1 asset", or "1,200 assets". */
export const count = (n: number, one: string, many = `${one}s`): string => `${number(n)} ${n === 1 ? one : many}`;

/** "a", "a and b", or "a, b, and c". */
export const listed = (names: readonly string[], word = 'and'): string => {
  const last = names.at(-1) ?? '';
  if (names.length < 2) return last;
  return `${names.slice(0, -1).join(', ')}${names.length > 2 ? ',' : ''} ${word} ${last}`;
};

/** "a, b, and 4 more". One more is written out, because "1 more" is no shorter. */
export const few = (names: readonly string[], most: number): string =>
  names.length > most + 1
    ? `${names.slice(0, most).join(', ')}, and ${number(names.length - most)} more`
    : names.join(', ');

const SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** Small numbers read better as words. */
export const spelled = (n: number): string => SMALL[n] ?? number(n);

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
