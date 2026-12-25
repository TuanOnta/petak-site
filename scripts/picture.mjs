// Takes the picture that chats and social networks show next to a link, and the icon for the home screen of a phone.
// Both are photographs of the built page, so build it first: pnpm build && pnpm picture

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { serve } from './serve.mjs';

const PORT = 4332;
/** @param {string} name */
const file = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));

const server = await serve(PORT);
const browser = await chromium.launch();

const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  reducedMotion: 'reduce',
  // The page refuses styles that it does not know, and these are only for the picture.
  bypassCSP: true,
});
await page.goto(`http://127.0.0.1:${PORT}/petak-site/`);
await page.addStyleTag({
  content: `
    header { position: static !important }
    header nav, .hero .actions, .hero .note, .hero p[class*="sentence"] { display: none !important }
    .bar { height: 112px !important; padding-inline: 56px !important; font-size: 1.15em }
    .hero { min-height: 518px !important; padding: 8px 56px 0 !important }
    .hero h1 { font-size: 96px !important }
    .hero .lead { max-width: 15em !important; font-size: 25px !important }
    .hero figure { --sign: 14px !important; top: 48% !important; right: -44px !important; width: 860px !important }
  `,
});
// Nobody can pick a building in a picture.
await page.locator('.hero .lead').evaluate((node) => {
  node.textContent = 'A map of what you run, who owns it, and what is affected. Open source, on your own servers.';
});
await page.waitForTimeout(300);
await page.screenshot({ path: file('petak.png') });

const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
const drawing = readFileSync(file('favicon.svg'), 'utf8').replace('rx="5"', 'rx="0"');
await icon.setContent(
  `<style>body { margin: 0 } svg { display: block; width: 180px; height: 180px }</style>${drawing}`,
);
await icon.screenshot({ path: file('apple-touch-icon.png') });

await browser.close();
server.close();
