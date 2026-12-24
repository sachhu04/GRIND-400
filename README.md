# GRIND 400

**400 Problems. One Goal.**

GRIND 400 turns the [original practice checklist](GRIND%20400.pdf) into a workspace for software engineering interview prep. Start with the first unsolved problem, log what you tried, and return to questions that need another pass. Your progress stays in the browser. [Open the live workspace](https://sachhu04.github.io/GRIND-400/#/).

![GRIND 400 landing page](docs/landing.png)

[Workspace overview screenshot](docs/overview.png)

| Problem sheet in light mode | Mobile overview |
| --- | --- |
| ![The Arrays & Hashing problem table](docs/problem-sheet.png) | <img src="docs/mobile.png" alt="GRIND 400 overview on a phone" width="260"> |

## Features

- **Problem sheet** with 400 problems in the PDF’s original numbering and 31 topics. Search by title, topic, or number, filter the sheet, and choose a random problem from the matching rows. Practice links put available free exercises first and label Premium links.
- **Practice tracking** with statuses, notes, bookmarks, a daily goal, and a shortcut back to the last problem you opened. The estimated finish uses first-time solves and includes days off over the latest 28 calendar days, or since your first solve if you started more recently.
- **Revision** with due-date ordering and manual revisions first when they share a due date. Optional spaced repetition schedules reviews 1, 3, 7, 14, and 30 days after solving or completing the previous review.
- **Analytics** with a keyboard-navigable activity calendar, weekly solves, topic progress, and streaks. The daily goal counts each problem once per local calendar day. Activity remains visible if you undo a solve.
- **Local data** with dark and light themes, JSON backup and restore, a confirmed reset, Markdown notes export, and an isolated demo in Settings. The keyboard shortcuts menu is next to search.
- **Offline workspace** after an online visit has finished caching the app. The sheet, notes, and progress are usable offline. Opening a practice problem on an external site requires a connection.

## Progress on multiple devices

- **One browser profile** · GRIND 400 saves progress in that profile for the site you opened. You can close the tab and resume at the same site address. Clearing site data or closing a private session can erase progress, so keep a JSON backup.
- **Another device** · In **Settings → Progress data**, export your JSON backup. Open GRIND 400 on the other device and import it from the same section. Repeat this when you switch devices. Imports validate the file and ask for confirmation before replacing the destination’s progress, notes, and settings. Version 1 backups still import. Existing version 1 browser progress loads automatically and is saved as version 2 on the first edit.
- **Different people** · Each person can use their own browser profile. People using the same profile on the same site will see the same progress. Demo edits stay in memory and are discarded when you exit or reload.

## Run locally

Use Node.js 20.19+ or 22.13+ in their respective release lines, or Node.js 24+.

```sh
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run Vitest, React Testing Library, and dataset validator tests |
| `npm run validate:data` | Check IDs, titles, topic grouping, and practice link metadata |
| `npm run test:e2e` | Run Playwright journeys against the production build under `/GRIND-400/` |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |

For browser regression tests, run the following after installing dependencies.

```sh
npm run build
npx playwright install chromium
npm run test:e2e
```

If Chromium is already available through Chrome, run `GRIND_BROWSER_CHANNEL=chrome npm run test:e2e` to use that installation. Browser tests cover data migration, import, export and reset, offline access and updates, keyboards and responsive layouts. To check every problem ID, title, and topic against the source PDF, install `pypdf` and run `python3 scripts/extract_problems.py --check`.

## Architecture

React and TypeScript run on Vite. The UI uses CSS, Lucide icons, Radix dialogs, and self-hosted Space Grotesk and JetBrains Mono. The landing page ships as readable HTML and workspace screens load on demand. The production build generates a versioned service worker that caches the app’s files. Progress stays in LocalStorage on the current browser profile and origin. The workspace sends no progress, notes, or analytics to a server.

```text
src/
  components/    Workspace shell and shared controls
  data/          Original PDF rows and separately maintained practice metadata
  features/      Landing, overview, sheet, analytics, revision, search, and settings
  state/         Filtering, navigation, local persistence, and progress rules
scripts/       PDF extraction, dataset validation, and offline build packaging
e2e/           Playwright tests against the built site
```

## Problem links

The PDF provides titles and topic groups. Practice metadata is maintained separately in `src/data/practice.json`. LeetCode links and difficulty labels come from a [public snapshot of its catalog](https://github.com/juyingnan/leetcode_problems). GeeksforGeeks alternatives were discovered in the [archived A2Z sheet](https://bugaddr.github.io/a2z_old_sheet/) and checked against the current practice pages. Other providers were matched against public problem statements.

Every row has a direct practice link. The audit requested every URL and checked LeetCode slugs, difficulty metadata, and Premium flags against the catalog snapshot after direct requests returned HTTP 403. SPOJ also returned HTTP 403 to the checker, and the same problem has a reachable GeeksforGeeks alternative. Third-party sites may require an account to submit. Where a linked exercise differs from the PDF title, the practice dialog can display the variant. The [GeeksforGeeks Rabin–Karp exercise](https://www.geeksforgeeks.org/problems/search-pattern-rabin-karp-algorithm--141631/1) supplies the Hard rating for #377. Six rows keep **Unknown** because their matching sources did not publish a difficulty label.

## Install and use offline

Open the production site online and let it finish loading. Use your browser’s install or add-to-home-screen control where available. You can also reopen the site offline in a regular tab. When an update is ready, select **Reload to update** to load it. Revisiting the site or switching back to its tab checks for a newer version. Backups and notes remain accessible offline.

## Deploy

The build runs as a static site with relative assets and hash-based routing. It uses no server, environment variables, authentication, or API keys.

### GitHub Pages

1. Commit and push the project to `main`, including the [Pages workflow](.github/workflows/deploy-pages.yml).
2. In the GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open **Actions → Check GRIND 400 and deploy to GitHub Pages**, select **Run workflow** on `main`, and open the deployment URL when it succeeds. For this repository, the default address is `https://sachhu04.github.io/GRIND-400/`.

Pull requests and pushes to `main` run lint, type checking, unit tests, PDF and dataset validation, the production build, and Playwright. **Deploy** is skipped on these runs. **Re-run all jobs** repeats the original trigger, so use **Run workflow** on `main` to publish after the checks pass. The build job uses Ubuntu 24.04 for compatibility with the pinned Playwright version.

If you have progress on localhost, export it there and import it on the hosted site. [GitHub Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

### Other hosts

- **Vercel** · Import the repository with the Vite preset. Use `npm run build` and output directory `dist`. [Vercel’s Vite guide](https://vercel.com/docs/frameworks/frontend/vite)
- **Netlify** · Use `npm run build` as the build command and `dist` as the publish directory. [Netlify’s Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

## Contributions and references

Practice workflow references include [NeetCode 150](https://neetcode.io/practice), [Striver’s A2Z Sheet](https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet), [Striver’s SDE Sheet and current 180 sheet](https://takeuforward.org/prep-hub/strivers-180-master-dsa-patterns), and [hynts](https://hynts.in/preparation/20-essential-dsa-patterns/). The workspace design takes cues from [shadcn’s dashboard block](https://ui.shadcn.com/blocks), the [Kiranism dashboard starter](https://github.com/Kiranism/next-shadcn-dashboard-starter), [Vercel’s shadcn dashboard template](https://vercel.com/templates/next.js/next-js-and-shadcn-ui-admin-dashboard), [Linear](https://linear.app/), [Apple’s Mac site](https://www.apple.com/mac/), and [GitHub’s contribution calendar](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/viewing-contributions-on-your-profile).

When correcting a practice link, include the platform’s problem statement and difficulty source in the pull request. Preserve the PDF’s row IDs, titles, topic names, and sequence. To regenerate the source rows, install `pypdf` and run `python3 scripts/extract_problems.py`. Run lint, type checking, the unit and browser tests, dataset validation, and the production build before submitting.

The application code is under the [MIT License](LICENSE). Font licenses are included in [public/fonts](public/fonts).
