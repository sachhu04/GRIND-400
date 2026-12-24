# GRIND 400

**400 Problems. One Goal.**

GRIND 400 turns the [original practice checklist](GRIND%20400.pdf) into a workspace for software engineering interview prep. Start with the first unsolved problem, log what you tried, and return to questions that need another pass. Your progress stays in the browser.

![GRIND 400 landing page](docs/landing.png)

[Workspace overview screenshot](docs/overview.png)

| Problem sheet in light mode | Mobile overview |
| --- | --- |
| ![The Arrays & Hashing problem table](docs/problem-sheet.png) | <img src="docs/mobile.png" alt="GRIND 400 overview on a phone" width="260"> |

## Features

- **Problem sheet** with 400 unique problems in the PDF’s original numbering, wording, and 31 topic groups. Search by title, topic, or number. Filter by difficulty, platform, status, bookmarks, or revision and sort within each topic.
- **Practice tracking** with four statuses, personal notes, bookmarks, a daily solving target, and one-click access to the next unsolved problem and a shuffle you can repeat from the overview. Notes save as you type. Open global search with `⌘K` or `Ctrl+K`.
- **Revision workspace** for queued, attempted, bookmarked, and annotated problems. Optional spaced repetition starts one day after a solve and schedules subsequent reviews 3, 7, 14, and 30 days after the prior completed review.
- **Analytics** with a keyboard-navigable activity heatmap, weekly solves, topic and difficulty breakdowns, and streaks. The daily goal counts unique problems solved on that date. Activity remains a historical record if you undo a solve.
- **Local data** with dark and light themes, a versioned LocalStorage schema, JSON export and import, and a confirmed reset. Browser data is separate for each origin.

## Progress on multiple devices

- **One browser profile** · GRIND 400 saves progress in that profile for the site you opened. You can close the tab and resume at the same site address. Clearing site data or closing a private session can erase progress, so keep a JSON backup.
- **Another device** · In **Settings → Progress data**, export your JSON backup. Open GRIND 400 on the other device and import it from the same section. Repeat this when you switch devices. Imports replace the destination’s progress, including its notes and settings.
- **Different people** · Each person can use their own browser profile. People using the same profile on the same site will see the same progress.

## Run locally

Use Node.js 20.19+ or 22.13+ in their respective release lines, or Node.js 24+.

```sh
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run Vitest and React Testing Library tests |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |

## Architecture

React and TypeScript run on Vite. Tailwind CSS, Lucide, Radix dialog primitives, and self-hosted Space Grotesk and JetBrains Mono make up the UI. Framer Motion handles the completion animation and Recharts renders the weekly chart.

```text
src/
  components/    Workspace shell and shared controls
  data/          Original PDF rows and separately maintained practice metadata
  features/      Landing, overview, sheet, analytics, revision, search, and settings
  state/         Filtering, navigation, local persistence, and progress rules
scripts/
  extract_problems.py   Re-extracts rows and validates all PDF index ranges
```

## Problem links

The PDF provides titles and topic groups. Practice metadata is maintained separately in `src/data/practice.json`. LeetCode links and difficulty labels come from a [public snapshot of its catalog](https://github.com/juyingnan/leetcode_problems). GeeksforGeeks alternatives were discovered in the [archived A2Z sheet](https://bugaddr.github.io/a2z_old_sheet/) and checked against the current practice pages. Other providers were matched against public problem statements.

Every row has a direct practice link. LeetCode catalog matches were checked by title and slug, and direct LeetCode requests returned HTTP 403 during verification. Some destinations label problems as premium or require an account to submit. The app labels known LeetCode Premium links, shows checked alternatives where available, and supports a search fallback for rows without a direct match. Difficulty stays **Unknown** when a reliable provider label is unavailable. Since the PDF lists titles without statements, related versions with meaningful differences are labeled when linked.

## Deploy

The build runs as a static site with relative assets and hash-based routing. It uses no server, environment variables, authentication, or API keys.

### GitHub Pages

1. Commit and push the project to `main`, including the [Pages workflow](.github/workflows/deploy-pages.yml).
2. In the GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open **Actions → Deploy GRIND 400 to GitHub Pages**, select **Run workflow** on `main`, and open the deployment URL when it succeeds. For this repository, the default address is `https://sachhu04.github.io/GRIND-400/`.

The workflow checks lint and tests before building and publishing `dist/`. It runs on demand so you can choose when to publish. If you have progress on localhost, export it there and import it on the hosted site. [GitHub Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

### Other hosts

- **Vercel** · Import the repository with the Vite preset. Use `npm run build` and output directory `dist`. [Vercel’s Vite guide](https://vercel.com/docs/frameworks/frontend/vite)
- **Netlify** · Use `npm run build` as the build command and `dist` as the publish directory. [Netlify’s Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

## References and contributions

Practice workflow references include [NeetCode 150](https://neetcode.io/practice), [Striver’s A2Z Sheet](https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet), [Striver’s SDE Sheet and current 180 sheet](https://takeuforward.org/prep-hub/strivers-180-master-dsa-patterns), and [hynts](https://hynts.in/preparation/20-essential-dsa-patterns/). The workspace design takes cues from [shadcn’s dashboard block](https://ui.shadcn.com/blocks), the [Kiranism dashboard starter](https://github.com/Kiranism/next-shadcn-dashboard-starter), [Vercel’s shadcn dashboard template](https://vercel.com/templates/next.js/next-js-and-shadcn-ui-admin-dashboard), [Linear](https://linear.app/), [Apple’s Mac site](https://www.apple.com/mac/), and [GitHub’s contribution calendar](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/viewing-contributions-on-your-profile).

When correcting a practice link, include the platform’s problem statement and difficulty source in the pull request. Preserve the PDF’s row IDs, titles, topic names, and sequence. To regenerate the source rows, install `pypdf` and run `python3 scripts/extract_problems.py`. Run the tests, lint, type-check, and build before submitting.

The application code is under the [MIT License](LICENSE). Font licenses are included in [public/fonts](public/fonts).
