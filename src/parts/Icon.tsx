// Line drawings on a grid of 24 x 24, from the petak app.

const PATHS = {
  arrow: 'M7 17L17 7M9 7h8v8',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  close: 'M6 6l12 12M18 6L6 18',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  down: 'M7 10l5 5l5-5',
  plus: 'M12 5v14M5 12h14',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
} as const;

export type IconName = keyof typeof PATHS;

export const Icon = ({ name, path, size = 20 }: { name?: IconName; path?: string; size?: number }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    style={{ flex: 'none' }}
  >
    <path d={path ?? (name ? PATHS[name] : '')} />
  </svg>
);
