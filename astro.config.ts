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
  // There is one page, so nobody would reuse a style sheet of its own.
  build: { inlineStylesheets: 'always' },
  integrations: [preact(), sitemap({ filter: (page) => !page.endsWith('/404/') })],
  image: { service: passthroughImageService() },
  markdown: { syntaxHighlight: false },
  // Spaces between words and links stay, as in any other HTML.
  compressHTML: true,
  devToolbar: { enabled: false },
  server: { host: '127.0.0.1' },
  // The page asks no other site for anything, and with these rules a browser would not let it.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
      ],
      // The drawings say in style attributes where their parts are and when they change.
      styleDirective: {
        resources: [
          { resource: "'self'", kind: 'element' },
          { resource: "'unsafe-inline'", kind: 'attribute' },
        ],
      },
    },
  },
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
