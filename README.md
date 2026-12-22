# GitPulse

**Your GitHub has a beat.** Type a username and GitPulse turns the last year of contributions into a drum machine: seven weekdays are seven instruments, and every week is one step.

Live at [gitpulse-theta.vercel.app](https://gitpulse-theta.vercel.app).

## What it does

**A profile (`/pulse/[username]`)**

- **The year on repeat.** The contribution graph as a step sequencer. Paint your own beats, mute Mondays, change tempo or sound kit, and save the result as a WAV. Every past year is its own record, back to the day the account was made.
- **Liner notes.** Loudest weekday, biggest day, longest run, current run, and the hours commits land.
- **Tracklist.** Original repos by stars, latest push, or longest untouched.
- **Soundcheck.** A short list of things to fix on the profile, each with a link to the page where you fix it.
- **Standup, written.** Recent public commits grouped by repo, copied as Markdown.
- **Open mic.** Fresh, unclaimed "good first issue" tickets in the languages the account writes.
- **Share it.** An image or a video with sound, sized for stories, feeds or wide posts, with one-tap posting to X, LinkedIn, WhatsApp, Threads, Bluesky, Reddit and Facebook. Clash results can be shared the same way.
- **Take it home.** An animated card for your README.

**Clash (`/compare?a=x&b=y`)** puts two developers on two beatmatched decks with a crossfader and settles it over seven rounds.

**Crate (`/crate`)** flips through the most starred new repos, by language and time span. Keep the good ones in your bag.

Sixteen hidden tracks are scattered around the site. The hints are in the footer.

On a phone, a profile becomes a swipeable pager with its own tab bar.

## Embeds

```markdown
[![GitPulse](https://gitpulse-theta.vercel.app/api/card/USERNAME)](https://gitpulse-theta.vercel.app/pulse/USERNAME)
![GitPulse](https://gitpulse-theta.vercel.app/api/badge/USERNAME)
```

`/api/card/USERNAME?ink=` accepts `bubblegum`, `marigold`, `pool`, `mint`, `clementine` or `lilac`.

## Run it

```bash
npm install
npm run dev
```

Optional: set `GITHUB_TOKEN` in `.env.local` to raise the server's GitHub limit from 60 to 5,000 requests an hour. It needs no scopes. Without it, when the server runs out, the page retries from the visitor's own browser, which has its own limit.

## How it works

- Next.js 16, React 19 and plain CSS. No UI, chart or audio libraries.
- `lib/github.ts` loads data and runs on both server and browser. The full-year calendar is read from GitHub's public contributions page, because the REST API does not offer it without a token. If that page is unavailable, or for organisations, the year is rebuilt from public commits and pushes, and the page says so.
- `lib/audio.ts` synthesises every sound with Web Audio.
- `lib/sleeve.ts` draws each record sleeve from a hash of the name, so a name always gets the same art.
- Counts cover public activity only. Commit lists use the latest 100 public commits.

The display font is [Bagel Fat One](https://fonts.google.com/specimen/Bagel+Fat+One) (SIL Open Font License, in `assets/`).

Built by [Sreyas Sai](https://sreyassai.online).
