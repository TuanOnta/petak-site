# petak-site

The website of [petak](https://github.com/TuanOnta/Petak), a self-hosted map of your infrastructure: what you run, who owns it, and what is affected when it fails.

**[Look at it](https://tuanonta.github.io/petak-site/)**

![When it fails, know who to call. A company as a city. One old server has failed, and every building that needs it is yellow.](public/petak.png)

Nothing on the page is a picture of petak, except for one. The maps come from the drawing engine of the app, and the answers from the same rules, so visitors can let any part of a small company fail and see who has to know.

## Work on it

You need [Node.js](https://nodejs.org) 22.23.4 or newer, and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm dev                               # then open http://127.0.0.1:4321/petak-site/
```

| Command                        | Does                                                                         |
| ------------------------------ | ---------------------------------------------------------------------------- |
| `pnpm check`                   | Format, lint, types, and unit tests. Run it after every change               |
| `pnpm exec playwright install` | The browsers for the next one. Once is enough                                |
| `pnpm e2e`                     | Builds the site and tries every part of it, in three browsers and on a phone |
| `pnpm picture`                 | Takes the picture for links again, after `pnpm build`                        |
| `pnpm publish-site`            | Builds the site and puts it online                                           |

## Where things are

```
src/city/       the drawing engine: shapes, places of labels, and the picture itself
src/company/    the demo company, and the rules that decide what a failure affects
src/parts/      everything that answers to a hand, such as the city at the top
src/sections/   the sections of the page, from top to bottom
src/links.ts    every address that leads away from the site
e2e/            tests in a browser
scripts/        putting the site online, the picture for links, and asking petak again
```

`src/company/answers.json` holds 93 answers of the real `petak impact`: one for every asset of the demo company, and more for texts that people paste. The unit tests compare the page with them. When the rules of petak change, `scripts/answers.mjs` asks it again.

## Put it online

`pnpm publish-site` builds the site and pushes it to the branch `gh-pages`. GitHub Pages shows that branch. When the site moves to another address, change `site` and `base` in `astro.config.ts`, and the address in `public/robots.txt`.

## License

[Apache License 2.0](LICENSE), the same as petak. The fonts have [a license of their own](NOTICE). Nothing in the pictures is real.
