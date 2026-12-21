# GitPulse

Inspect public GitHub profiles, repositories, event cadence, and language sizes.

GitPulse follows the rules in [`DESIGN.md`](./DESIGN.md): a flat drafting-white light mode and git-dark mode using `IBM Plex Sans` and `IBM Plex Mono`, table-first repository scanning, and zero decorative chrome. Paste a username, a full `github.com/...` URL, or type `userA vs userB` to compare two accounts.

## What's Inside

- **Transparent 5-Axis Index (`0–100`)** — Breakdown across *Activity & Recency (25)*, *Original Impact (25)*, *Originality & Output (20)*, *Repo Hygiene (15)*, and *Community & Tenure (15)*, with exact point evidence shown inline.
- **Profile Classification & Hygiene Audit** — Inferred engineering archetype with the exact language/topic signals that triggered it, alongside description, license, topic tagging, and 90-day maintenance coverage on authored repositories.
- **Public Activity Cadence** — Weekday distribution, 24-hour UTC rhythm, event mix, and most active recent repositories derived strictly from up to 100 public GitHub events.
- **Interactive Repository Explorer** — Search by name/description/topic, filter by *Authored / Forks / Archived / All* and language, sort by weighted impact score or stars/recency/forks/size, switch between grid and compact table views, copy `git clone` commands, and open an inline **README & Language Bytes Inspector**.
- **Side-by-Side Comparison (`/compare`)** — Compare two GitHub profiles head to head with dual 5-axis score bars, metrics ledger, language breakdown, flagship repositories, and shared overlap.
- **Global Command Palette (`⌘K` or `/`)** — Jump directly to any username, type `torvalds vs antfu` to compare, reopen recent dossiers from `localStorage`, or switch theme.
- **Export & Embed Studio** — Live preview and copyable Markdown for dynamic SVG **README cards** and **score badges**, formatted Markdown briefs, Slack/plain-text summaries, downloadable JSON telemetry (`gitpulse/v2`), and a clean print stylesheet for saving dossiers as PDF.

## Dynamic Endpoints

| Route | Response | Purpose |
| :--- | :--- | :--- |
| `/pulse/[username]` | HTML | Full developer or organization dossier |
| `/compare?a=[userA]&b=[userB]` | HTML | Head-to-head profile comparison |
| `/api/card/[username]?theme=light\|dark` | `image/svg+xml` | Embeddable 640×224 GitHub README dossier card |
| `/api/badge/[username]?theme=light\|dark` | `image/svg+xml` | Compact shields-style score badge |
| `/api/repo/[owner]/[repo]` | `application/json` | Live repository language byte shares and README excerpt |

### Embedding a Card or Badge

```markdown
[![GitPulse Dossier](https://your-deployment.vercel.app/api/card/USERNAME?theme=light)](https://your-deployment.vercel.app/pulse/USERNAME)

[![GitPulse Score](https://your-deployment.vercel.app/api/badge/USERNAME?theme=dark)](https://your-deployment.vercel.app/pulse/USERNAME)
```

## Tech Stack

- **Framework:** Next.js 16 (App Router, Server Components, Route Handlers)
- **Language:** TypeScript 5
- **UI & Styling:** React 19, Tailwind CSS v4, custom CSS tokens (`IBM Plex Sans`, `IBM Plex Mono`)
- **Theming:** `next-themes` (crisp white light default + `#0d1117` dark)
- **Icons:** Lucide React
- **Data Source:** GitHub REST API v3 with in-memory TTL caching and in-flight deduplication

## Running Locally

```bash
git clone https://github.com/Sreyaaas/GitPulse.git
cd GitPulse
npm install
npm run dev
```

Open `http://localhost:3000`.

### Optional: Higher GitHub Rate Limits

GitHub limits unauthenticated server requests to 60/hour per IP. For self-hosted or production deployments, add a personal access token (no special scopes needed for public data) to `.env.local`:

```bash
GITHUB_TOKEN=ghp_your_token_here
```

## Notes on Accuracy

- Stars, forks received, language distribution, and hygiene metrics focus on **original (non-forked) repositories** by default.
- For accounts with more than 100 public repositories, GitPulse fetches the two most recently pushed pages (up to 200 repos) and labels the dossier when a sample is partial.
- Activity cadence charts reflect only public events returned by GitHub's `/events/public` endpoint (~90-day retention window).

## Author

Built by [Sreyas Sai](https://sreyassai.online).
