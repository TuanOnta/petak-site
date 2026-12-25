// Serves `dist` the way GitHub Pages does: below the name of the repository, packed, and with 404.html for whatever is
// missing.
//
//   node scripts/serve.mjs [port]

import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';

const ROOT = resolve(fileURLToPath(import.meta.url), '../../dist');
const BASE = '/petak-site';

/** @type {Record<string, string>} */
const TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
};

/**
 * The file for an address, or nothing when there is none.
 * @param {string} address
 */
const fileFor = (address) => {
  if (!address.startsWith(`${BASE}/`)) return undefined;
  const file = resolve(join(ROOT, decodeURIComponent(address.slice(BASE.length))));
  if (file !== ROOT && !file.startsWith(ROOT + sep)) return undefined;
  const real = existsSync(file) && statSync(file).isDirectory() ? join(file, 'index.html') : file;
  return existsSync(real) ? real : undefined;
};

/** @param {number} port */
export const serve = (port) =>
  new Promise((done) => {
    const server = createServer(({ url = '/', headers }, reply) => {
      const { pathname } = new URL(url, 'http://127.0.0.1');
      const file = fileFor(pathname);
      const missing = join(ROOT, '404.html');
      if (!file && !existsSync(missing)) {
        reply.writeHead(404).end();
        return;
      }
      const shown = file ?? missing;
      const type = TYPES[extname(shown)] ?? 'application/octet-stream';
      const packs = /text|svg|xml/.test(type) && String(headers['accept-encoding']).includes('gzip');
      reply.writeHead(file ? 200 : 404, { 'content-type': type, ...(packs ? { 'content-encoding': 'gzip' } : {}) });
      const content = createReadStream(shown);
      if (packs) content.pipe(createGzip()).pipe(reply);
      else content.pipe(reply);
    });
    server.listen(port, '127.0.0.1', () => done(server));
  });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] ?? 4331);
  await serve(port);
  console.log(`http://127.0.0.1:${port}${BASE}/`);
}
