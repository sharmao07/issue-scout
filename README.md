<h1 align="center">Issue Scout</h1>

<p align="center">
  <strong>Find open-source GitHub issues that fit your skill level, interests, and goals.</strong><br>
  A focused workspace for discovering, vetting, and tracking your next contribution — without the noise.
</p>

<p align="center">
  <a href="https://first-pr-scout.vercel.app/"><strong>Live App</strong></a> ·
  <a href="#overview">Overview</a> ·
  <a href="#traction">Traction</a> ·
  <a href="#features">Features</a> ·
  <a href="#how-issue-scout-compares">Comparison</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#contributing">Contributing</a>
</p>

<p align="center">
  <a href="https://github.com/sharmao07/issue-scout/blob/main/LICENSE.md"><img alt="MIT License" src="./docs/badges/license.svg" height="28"></a>
  <a href="https://nextjs.org/"><img alt="Next.js 16.5" src="./docs/badges/next.svg" height="28"></a>
  <a href="https://react.dev/"><img alt="React 19" src="./docs/badges/react.svg" height="28"></a>
  <a href="https://vitest.dev/"><img alt="105 tests passing" src="./docs/badges/tests.svg" height="28"></a>
</p>

<p align="center">
  <em>Grew organically to <strong>80+ users</strong> through <a href="https://stardance.hackclub.com/">Stardance by Hack Club</a> — with no advertising.</em>
</p>

---

## Overview

Finding a good first issue on GitHub usually takes longer than fixing it. Search results are noisy, labels are inconsistent, stale assignments hide in the comments, and there is nowhere to keep track of what you are actually working on.

Issue Scout brings that whole loop into one place: **search live GitHub issues → estimate difficulty → check whether the issue is still available → save it → track your progress to the pull request.**

- **Live GitHub search:** Query public issues directly; no stale static list.
- **Skill-level hints:** Estimates beginner, intermediate, or advanced from issue labels.
- **Readiness & live status:** Surfaces repository activity, contribution guides, assignees, and recent discussion.
- **GSoC 2027 watchlist:** A dedicated spotlight for exploring GSoC organizations and scoping issues to them.
- **Private by default:** Saved issues, checklists, notes, and PR links live in your browser's `localStorage`.
- **No accounts, no tracking, no database required.**

> **Note:** Skill levels and readiness scores are automated estimates, not guarantees. Always read the original issue and the repository's contribution guidelines before starting work.

## Traction

Issue Scout grew to **80+ users** organically through **[Stardance](https://stardance.hackclub.com/)**, a program by **[Hack Club](https://hackclub.com/)**. There was no paid promotion or advertising — users found it through the Stardance community.

## Features

### Discovery & ranking
- Search live public GitHub issues by keyword, language, label, age, and status.
- Results are re-ranked on top of GitHub search using query relevance, label fit, skill-level fit, freshness, discussion signal, and issue clarity.
- Queries are sanitized and compacted to stay safely within GitHub's search rules.
- Shareable URLs preserve your query, filters, pagination, and GSoC organization selection.

### GSoC 2027 spotlight
- A visually distinct **Google Summer of Code 2027** watchlist — not another dropdown filter.
- Search, filter, and browse **183 organizations from the GSoC 2026 cohort**, grouped by category and tagged with topics and technologies.
- 178 of the 183 organizations are mapped to GitHub handles, so you can browse their live issues directly from the org card. The remaining five link to their project ideas, contributor guides, or websites.
- GSoC badges appear on matching issue cards, with an active filter bar in the results.

> The official GSoC 2027 mentoring organization list is not published yet — organization applications close **February 2, 2027**. Until Google announces the 2027 list, Issue Scout shows the 2026 cohort as the best available signal. The list will be replaced once the official data is available.

### Issue context & readiness
- Read full issue descriptions and open issues directly on GitHub.
- Automated **readiness score (0–100)** based on issue clarity, repository activity, and contribution documentation.
- **Live status check:** Current state, assignees, lock status, comments, and recent discussion.
- Repository health: stars, forks, open issues, last push, license, default branch, and contribution guides.

### Contribution tracking
- Save issues to a local shortlist.
- Work through an 8-step contribution checklist.
- Track status (`Not started`, `Investigating`, `Working on it`, `PR opened`, `Completed`), add notes, and save a validated PR link.

### Privacy & security
- Content Security Policy, HSTS, frame protection, and other hardening headers.
- Server-only API proxy; no GitHub credentials ever reach the browser.
- Strict input validation and canonical GitHub URL construction.
- Per-client rate limiting and upstream request timeouts.
- `npm audit` reports **0 known vulnerabilities**.

## How Issue Scout compares

There are excellent open-source contribution tools out there. Here is how Issue Scout is different from the ones people most often compare it with.

| Tool | What it does well | How Issue Scout differs |
| :--- | :--- | :--- |
| **GitHub issue search** ([github.com](https://github.com/issues)) | Native, exhaustive, supports advanced qualifiers. | Issue Scout adds guided filters, estimated skill levels, relevance re-ranking, readiness scoring, live availability checks, a local contribution tracker, and a GSoC org spotlight. |
| **[Good First Issue](https://goodfirstissue.dev/)** & **[goodfirstissue.org](https://www.goodfirstissue.org/)** | Curated/indexed lists of beginner-friendly issues and repos, with large indexes. | Issue Scout searches GitHub live for any keyword and filter combination — not only pre-indexed beginner labels — then helps you vet and track each issue in one workflow. |
| **[Up For Grabs](https://up-for-grabs.net/)** | Long-running directory of projects that curate newcomer-friendly tasks. | Up For Grabs is project-centric and curated. Issue Scout is issue-centric, searches live data across GitHub, surfaces repository readiness signals, and includes a private progress tracker. |
| **[CodeTriage](https://www.codetriage.com/)** | Sends daily issues from repositories you subscribe to. | CodeTriage is inbox- and subscription-driven. Issue Scout is on-demand discovery filtered by language, difficulty, age, label, and GSoC organization, with readiness context before you commit. |
| **[Help Wanted](https://helpwanted.dev/)** | Large live feed of `good first issue` / `help wanted` issues with difficulty scoring. | Help Wanted is a broad feed. Issue Scout pairs discovery with a per-issue readiness breakdown, live assignee/comment checks, a contribution checklist, and GSoC 2027 organization scoping. |
| **GSoC org directories** — [gsocorganizations.dev](https://www.gsocorganizations.dev/), [gsocorganizations.xyz](https://gsocorganizations.xyz/), [FindMyGSoC](https://findmygsoc.vercel.app/) | Deep organization history, tech stacks, filters, AI matching, and proposal helpers. | Those tools focus on choosing an org. Issue Scout integrates a GSoC 2027 watchlist into an issue-discovery workspace, so you can move from org → live GitHub issues → readiness check → contribution tracker without switching sites. |

### In short

1. **End-to-end workflow, not just a list:** discovery, vetting, saving, and progress tracking live together.
2. **Live GitHub search:** works for any repository or topic, not only curated collections.
3. **Readiness before commitment:** clarity, repository activity, contribution docs, and live assignee status in one view.
4. **GSoC organizations meet real issues:** GSoC scoping feeds directly into the same issue search, rather than living in a separate directory.
5. **Private and lightweight:** no sign-up, no server-side profile, and all personal progress stays local.
6. **Open source under MIT:** self-host it, inspect it, or contribute to it.

## Getting Started

Requires **Node.js 20 or later**. No API keys are required to run locally.

```bash
git clone https://github.com/sharmao07/issue-scout.git
cd issue-scout
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

### Optional configuration

| Variable | Purpose |
| :--- | :--- |
| `GITHUB_TOKEN` | Optional **server-only** GitHub token that raises API rate limits. Never expose it with a `NEXT_PUBLIC_` prefix. |

## Architecture

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js 16.5 (App Router) | Route handlers for GitHub API requests, caching, and rendering |
| **Frontend** | React 19 + Tailwind CSS v4 + custom design system | Responsive editorial UI with light/dark modes |
| **Server utilities** | TypeScript | Rate limiting, URL validation, query sanitization, ranking, readiness scoring |
| **Data** | Embedded GSoC snapshot + live GitHub API | GSoC 2027 watchlist and live public issue data |
| **Storage** | Browser `localStorage` | Local bookmarks, checklists, notes, and PR links |
| **Testing** | Vitest | 105 tests covering API routes, ranking, security helpers, GSoC data, and URL state |

### Request flow

```
Browser (React)
  → /api/issues, /api/issue-preview, /api/issue-availability, /api/repository
    → rate limit + input validation
    → GitHub REST API (server-side, optional GITHUB_TOKEN)
    → canonical URL mapping + ranking / readiness
  → rendered issue cards and dossier drawer
```

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production server |
| `npm run lint` | Run ESLint |
| `npm run test` | Run the Vitest suite |

## Data & attribution

- Issue and repository data comes from the public [GitHub REST API](https://docs.github.com/rest).
- GSoC organization data is a snapshot of the 2026 cohort sourced via [gsocorganizations.dev](https://www.gsocorganizations.dev/) and the official [Google Summer of Code](https://summerofcode.withgoogle.com/) program.
- Issue Scout is an independent project and is not affiliated with GitHub or Google.

## Contributing

Bug reports, feature ideas, and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR.

## License

Issue Scout is released under the [MIT License](LICENSE.md).
