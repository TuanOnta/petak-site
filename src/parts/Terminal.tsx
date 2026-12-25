// `petak impact`, to try. It understands what the real one understands, and says the same.

import { useRef, useState } from 'preact/hooks';
import { ask } from '../company/answer';
import { read } from '../company/paste';
import styles from './Terminal.module.css';

const EXAMPLES = [
  ['A server', 'legacy-fraud-vm'],
  ['A line of a log', 'dial tcp 192.0.2.29:8443: connect: connection refused'],
  ['A pod that is long gone', 'payment-prod/payment-7d9f8b6c5d-x2x9k'],
  ['Two at once', 'redis-session payment-api'],
  ['A typing mistake', 'paymnet'],
] as const;

/** Several names are several assets. Anything else is one text, such as a line of a log. */
const partsOf = (text: string): string[] => {
  const words = text.trim().split(/\s+/);
  return words.length > 1 && words.every((word) => read(word).only) ? words : [text.trim()];
};

/** As somebody has to type it. A text with spaces in it needs quotes. */
const typed = (parts: readonly string[]): string =>
  parts.map((part) => (/^[\w./:@-]+$/.test(part) ? part : `'${part.replaceAll("'", "'\\''")}'`)).join(' ');

export const Terminal = () => {
  const [asked, setAsked] = useState<string>(EXAMPLES[0][1]);
  const [text, setText] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const parts = partsOf(asked);
  const { text: answer, found } = ask(parts);
  const [first, ...rest] = answer.split('\n');
  const run = (what: string) => {
    if (!what.trim()) return;
    setAsked(what);
    setText('');
  };
  return (
    <div class={styles.terminal}>
      <ul class={styles.examples} aria-label="Examples">
        {EXAMPLES.map(([name, example]) => (
          <li key={name}>
            <button type="button" aria-pressed={asked === example} onClick={() => run(example)}>
              {name}
            </button>
          </li>
        ))}
      </ul>
      <div class={styles.screen}>
        <p class={styles.asked}>
          <span aria-hidden="true">$ </span>petak impact {typed(parts)}
        </p>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a long answer can be scrolled sideways, also with a keyboard */}
        <section tabIndex={0} aria-live="polite" aria-label="Answer" data-found={found.length > 0}>
          <pre>
            <strong>{first}</strong>
            {rest.length > 0 && `\n${rest.join('\n')}`}
          </pre>
        </section>
        <form
          class={styles.prompt}
          onSubmit={(event) => {
            event.preventDefault();
            run(text);
          }}
        >
          <label for="ask-petak">$ petak impact</label>
          <input
            id="ask-petak"
            ref={field}
            value={text}
            onInput={({ currentTarget }) => setText(currentTarget.value)}
            placeholder="type or paste anything"
            autocomplete="off"
            autocapitalize="off"
            autocorrect="off"
            spellcheck={false}
            enterkeyhint="go"
          />
          <button type="submit">Ask</button>
        </form>
      </div>
    </div>
  );
};
