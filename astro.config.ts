import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders, passthroughImageService } from 'astro/config';

// Where the site is published. Change both lines when it moves to an address of its own.
const site = 'https://tuanonta.github.io';
const base = '/petak-site';

const from = (family: string, file: string) => `./node_modules/@fontsource-variable/${family}/files/${file}`;

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  integrations: [preact(), sitemap({ filter: (page) => !page.endsWith('/404/') })],
  image: { service: passthroughImageService() },
  // Spaces between words and links stay, as in any other HTML.
  compressHTML: true,
  devToolbar: { enabled: false },
  server: { host: '127.0.0.1' },
  // The fonts ship with the site. It asks nobody else for anything.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Red Hat Display',
      cssVariable: '--font-display',
      fallbacks: ['Segoe UI', 'sans-serif'],
      options: {
        variants: [
          {
            weight: '300 900',
            style: 'normal',
            src: [from('red-hat-display', 'red-hat-display-latin-wght-normal.woff2')],
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Red Hat Mono',
      cssVariable: '--font-mono',
      fallbacks: ['Consolas', 'monospace'],
      options: {
        variants: [
          { weight: '300 700', style: 'normal', src: [from('red-hat-mono', 'red-hat-mono-latin-wght-normal.woff2')] },
        ],
      },
    },
  ],
});
