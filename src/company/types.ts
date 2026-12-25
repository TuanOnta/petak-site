// The kinds of assets that the demo company has, with the icons and the building shapes of petak.

import type { Shape } from '../city/building';

interface TypeOf {
  readonly name: string;
  readonly shape: Shape;
  /** The `d` of its icon, on a grid of 24 x 24. */
  readonly icon: string;
  /** How a connection to it usually runs, and where a connection from it is written down. */
  readonly over: string;
  readonly foundIn: string;
}

export const TYPES = {
  'load-balancer': {
    name: 'Load balancer',
    shape: 'net',
    icon: 'M3 12h6M15 5h6M15 19h6M9 12l6-7M9 12l6 7M18 2l3 3l-3 3M18 16l3 3l-3 3',
    over: 'HTTPS 443',
    foundIn: 'Load balancer settings',
  },
  ingress: {
    name: 'Ingress',
    shape: 'gate',
    icon: 'M4 21V11a8 8 0 0 1 16 0v10M9 21v-9a3 3 0 0 1 6 0v9M2 21h20',
    over: 'HTTPS 443',
    foundIn: 'Ingress rule',
  },
  service: {
    name: 'Service',
    shape: 'svc',
    icon: 'M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5zM9 12h6M12 9v6',
    over: 'HTTP 80',
    foundIn: 'Service selector',
  },
  workload: {
    name: 'Workload',
    shape: 'work',
    icon: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
    over: 'TCP 8080',
    foundIn: 'CSV file',
  },
  database: {
    name: 'Database',
    shape: 'db',
    icon: 'M4.5 6c0-4 15-4 15 0s-15 4-15 0v12c0 4 15 4 15 0V6M4.5 12c0 4 15 4 15 0',
    over: 'TCP 5432',
    foundIn: 'CSV file',
  },
  cache: {
    name: 'Cache',
    shape: 'cache',
    icon: 'M12 3l9 4.5l-9 4.5l-9-4.5zM3 12l9 4.5l9-4.5M3 16.5L12 21l9-4.5',
    over: 'TCP 6379',
    foundIn: 'CSV file',
  },
  queue: {
    name: 'Queue',
    shape: 'queue',
    icon: 'M3 5h4v14H3zM10 5h4v14h-4zM17 5h4v14h-4z',
    over: 'TCP 9092',
    foundIn: 'CSV file',
  },
  server: {
    name: 'Server',
    shape: 'vm',
    icon: 'M4 3.5h16v5H4zM4 9.5h16v5H4zM4 15.5h16v5H4zM7 6h.01M7 12h.01M7 18h.01',
    over: 'TCP 8443',
    foundIn: 'CSV file',
  },
} as const satisfies Record<string, TypeOf>;

export type AssetType = keyof typeof TYPES;

/** The icon of a team. */
export const TEAM_ICON = 'M12 3l9 5l-9 5l-9-5zM3 8v6l9 5l9-5V8';
