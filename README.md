<h1 align="center">Issue Scout</h1>

<p align="center">
  <strong>Find open-source GitHub issues that fit your skill level and interests.</strong><br>
  A lightweight tool for discovering contribution opportunities without the noise.
</p>

<p align="center">
  <a href="https://issue-scout-chi.vercel.app/"><strong>Live App</strong></a> ·
  <a href="#overview">Overview</a> ·
  <a href="#features">Features</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#contributing">Contributing</a>
</p>

<p align="center">
  <em>Grew organically to <strong>80+ users</strong> with no advertising before I paused active updates.</em>
</p>

---

## Overview

Finding a good first issue on GitHub can take longer than actually fixing it. Issue Scout queries public GitHub issues and gives you the filters and context you need to pick something worth working on.

- **Focused search:** Filter public issues by keyword, language, label, creation date, and status.
- **Difficulty hints:** Estimated skill levels (beginner, intermediate, advanced) based on issue labels.
- **Readiness checks:** Quick visibility into repository activity, assignees, and contributing guides.
- **GSoC 2027 watchlist:** A highlighted Google Summer of Code spotlight with a searchable directory of the 183 organizations that mentored in GSoC 2026, GitHub issue scoping, and links to the official program and org history.
- **Smarter search:** Results are re-ranked by query relevance, freshness, approachability, clarity, and discussion signal, with queries kept safely within GitHub's limits.
- **Local and private:** Bookmarks, checklists, and notes live in your browser's `localStorage`—no account or database required.
- **Open source:** Licensed under the MIT License.

> **Note:** Skill levels and readiness scores are automated estimates, not guarantees. Always check the original issue and the repository's contribution guidelines before starting work.

## Features

### Discovery & Filtering
- Search across public GitHub issues by keyword, with relevance-aware ranking on top of GitHub results.
- Explore GSoC 2027 watchlist organizations by category, topic, or technology, then scope issue search to a selected org.
- Filter by programming language (`TypeScript`, `JavaScript`, `Python`, `Rust`, `Go`, `C++`, and more).
- Narrow down by label (`good first issue`, `help wanted`, `bug`, `documentation`).
- Filter by creation time (last 12 hours to older) and issue state (`open`, `closed`, or `all`).
- Copy shareable URLs that preserve your search query and active filters.

### Issue Context & Readiness
- Inspect full issue descriptions and jump directly to GitHub.
- Automated readiness score (0–100) based on repository activity and contribution docs.
- Live status check to verify whether an issue is still open or already assigned.

### Contribution Tracking
- Save interesting issues to a local **Saved Issues** list.
- Work through a built-in 8-step contribution checklist.
- Track progress (`Investigating`, `Working`, `PR Opened`, `Completed`), add notes, and save your PR link.

## Getting Started

Requires **Node.js 20 or later**. No API keys are required. Optionally set a server-only `GITHUB_TOKEN` to raise GitHub API rate limits (never expose it with a `NEXT_PUBLIC_` prefix).

```bash
git clone https://github.com/sharmao07/issue-scout.git
cd issue-scout
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

## Architecture

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router) | Route handlers for GitHub API requests, caching, and page rendering |
| **Frontend** | React 19 & Tailwind CSS | Clean, responsive UI |
| **Storage** | Browser `localStorage` | Local persistence for bookmarks, checklists, and notes |
| **Testing** | Vitest | Unit tests for API routes, ranking, GSoC data, rate limiting, and URL helpers |

> GSoC organization data is a snapshot of the 2026 cohort sourced from [gsocorganizations.dev](https://www.gsocorganizations.dev/) and the official [Google Summer of Code](https://summerofcode.withgoogle.com/) program. The 2027 mentoring org list has not been published yet; it will replace the watchlist once Google announces it.

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local development server |
| `npm run test` | Run the Vitest test suite |
| `npm run lint` | Run ESLint checks |
| `npm run build` | Create a production build |

## Contributing

Bug reports, ideas, and pull requests are welcome. Check [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR.

## License

Issue Scout is released under the [MIT License](LICENSE.md).
