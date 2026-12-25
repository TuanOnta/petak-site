// A button that copies a text, and says so.

import { useEffect, useState } from 'preact/hooks';
import { Icon } from './Icon';

interface Props {
  readonly text: string;
  readonly label: string;
  readonly class?: string;
  /** Only the icon is shown, and the label is spoken. */
  readonly small?: boolean;
}

export const Copy = ({ text, label, small = false, ...rest }: Props) => {
  const [said, setSaid] = useState<'copied' | 'failed'>();
  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(undefined), 2400);
    return () => clearTimeout(timer);
  }, [said]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setSaid('copied');
    } catch {
      setSaid('failed');
    }
  };
  const words = said === 'copied' ? 'Copied' : said === 'failed' ? 'Could not copy' : label;
  const icon = said === 'copied' ? 'check' : said === 'failed' ? 'close' : 'copy';
  return (
    <button type="button" {...rest} data-said={said} aria-label={small ? label : undefined} onClick={copy}>
      <Icon name={icon} />
      {small ? (
        <span class="unseen" role="status">
          {said && words}
        </span>
      ) : (
        <span aria-live="polite">{words}</span>
      )}
    </button>
  );
};
