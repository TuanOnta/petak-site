// Asks the real petak every question of `src/company/answers.json` again, and writes down what it says now. Run it when
// the rules of petak have changed. The database must hold the demo company, so do `petak seed demo` first.
//
//   DATABASE_URL=postgres://... node scripts/answers.mjs path/to/petak

import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';

const run = promisify(execFile);
const FILE = new URL('../src/company/answers.json', import.meta.url);
/** It opens its database for every question. More at once would only wait. */
const TOGETHER = 4;

const [petak] = process.argv.slice(2);
if (!petak || !process.env.DATABASE_URL) {
  console.error('Say where petak is, and set DATABASE_URL: node scripts/answers.mjs path/to/petak');
  process.exit(1);
}

/** @param {string} text */
const tidy = (text) => text.replaceAll('\r', '').trim();

/** @param {string[]} names */
const ask = async (names) => {
  try {
    const text = tidy((await run(petak, ['impact', ...names])).stdout);
    const said = JSON.parse((await run(petak, ['impact', '--json', ...names])).stdout);
    return {
      ask: names,
      // When something changed depends on the day on which the demo company was loaded.
      text: text.split('\n\nChanged lately')[0],
      changes: said.changedLately,
      assets: said.assets,
      groups: said.groups,
      teams: said.teams.map((/** @type {{ team: string | null, steps: number, assets: number }} */ one) => [
        one.team,
        one.steps,
        one.assets,
      ]),
    };
  } catch (error) {
    const said = tidy(String(/** @type {{ stderr?: string }} */ (error).stderr ?? ''));
    // Only a question that petak does not understand is an answer too. Everything else is a problem here.
    if (!said.startsWith('Error: th')) throw error;
    return { ask: names, error: said };
  }
};

/** @type {{ ask: string[] }[]} */
const known = JSON.parse(readFileSync(FILE, 'utf8'));
const answers = [];
for (let i = 0; i < known.length; i += TOGETHER) {
  answers.push(...(await Promise.all(known.slice(i, i + TOGETHER).map((one) => ask(one.ask)))));
}
writeFileSync(FILE, `[\n${answers.map((one) => ` ${JSON.stringify(one)}`).join(',\n')}\n]\n`);
console.log(`${answers.length} answers. Now run the unit tests.`);
