// Builds the site and puts it on the branch `gh-pages`, from where GitHub Pages shows it.
//
//   pnpm publish-site
//
// The branch only holds what was built, with one commit for every time it was published. Nothing is ever forced.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const DIST = join(ROOT, 'dist');
const BRANCH = 'gh-pages';

/**
 * @param {string[]} args
 * @param {Record<string, string>} [env]
 */
const git = (args, env = {}) =>
  execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', env: { ...process.env, ...env } }).trim();

/** @param {string[]} args */
const quietly = (args) => {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};

if (git(['status', '--porcelain'])) {
  console.error('Commit your changes first, so that the published site always belongs to a commit.');
  process.exit(1);
}

execFileSync(process.execPath, [join(ROOT, 'node_modules/astro/bin/astro.mjs'), 'build'], {
  cwd: ROOT,
  stdio: 'inherit',
});
// Without this file, GitHub leaves out every folder that starts with an underscore.
writeFileSync(join(DIST, '.nojekyll'), '');

const scratch = mkdtempSync(join(tmpdir(), 'petak-site-'));
try {
  // An index of its own, so that the one of the working tree stays as it is.
  const env = {
    GIT_DIR: git(['rev-parse', '--absolute-git-dir']),
    GIT_WORK_TREE: DIST,
    GIT_INDEX_FILE: join(scratch, 'index'),
  };
  // The page allows its scripts by their exact bytes, so git must not touch the ends of the lines.
  git(['-C', DIST, '-c', 'core.autocrlf=false', 'add', '--all', '--force', '.'], env);
  const tree = git(['write-tree'], env);

  quietly(['fetch', 'origin', BRANCH]);
  const parent = quietly(['rev-parse', '--verify', '--quiet', `refs/remotes/origin/${BRANCH}`]);
  if (parent && git(['rev-parse', `${parent}^{tree}`]) === tree) {
    console.log('Nothing has changed since the last time.');
  } else {
    const message = `chore: publish the site from ${git(['rev-parse', '--short', 'HEAD'])}`;
    const commit = git(['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', message]);
    git(['push', 'origin', `${commit}:refs/heads/${BRANCH}`]);
    console.log(`Published ${commit.slice(0, 7)}. GitHub shows it in about a minute.`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
