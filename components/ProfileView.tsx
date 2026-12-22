"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WEEKDAYS, ago, analyze, fmtDay, fmtNum, plural, soundcheck, standup, toSong, topWords, type Stats } from "@/lib/analyze";
import { KITS, clipSteps } from "@/lib/audio";
import { gh, loadCalendar, type LoadResult, type Profile, type Repo } from "@/lib/github";
import { GOLD, PALETTES, paletteFor, type Palette } from "@/lib/palettes";
import { copyText, getStored, setStored, useMounted } from "@/lib/store";
import { profilePainter, type FormatId } from "@/lib/shareArt";
import { Sleeve, Vinyl } from "./Art";
import { useEggs } from "./Eggs";
import { useProfile } from "./Gate";
import { PlayButton, Sequencer, useDeck } from "./Sequencer";
import { ShareSheet } from "./ShareSheet";
import { Shell } from "./Shell";
import { Loading, Lost } from "./States";

const NONE: string[] = [];

export function ProfileGate({ username, initial, year }: { username: string; initial: LoadResult; year: number | null }) {
  const result = useProfile(username, initial);
  if (!result) return <Loading name={username} />;
  if (!result.ok) return <Lost name={username} result={result} />;
  return <ProfileView profile={result.profile} startYear={year} />;
}

const unit = (p: Profile, n: number) => (p.calendar ? "contribution" : "public event") + (n === 1 ? "" : "s");

/** One pressing of the record: the last twelve months (year is null) or a single calendar year. */
function press(p: Profile, year: number | null) {
  const stats = analyze(p);
  return { p, year, stats, original: toSong(p, stats) };
}

function ProfileView({ profile: base, startYear }: { profile: Profile; startYear: number | null }) {
  const [edition, setEdition] = useState(() => press(base, null));
  const { p, year, stats, original } = edition;
  const d = useDeck(original);
  const { setSong } = d;
  const [pending, setPending] = useState<number | null | undefined>(undefined);
  const [yearError, setYearError] = useState("");
  const latest = useRef(0);
  const years = useMemo(() => {
    if (!base.calendar) return [];
    const now = new Date().getUTCFullYear();
    const first = Math.max(2007, Number(base.createdAt.slice(0, 4)));
    return Array.from({ length: now - first + 1 }, (_, i) => now - i);
  }, [base]);

  const pickYear = useCallback(async (y: number | null) => {
    const ticket = ++latest.current;
    setYearError("");
    setPending(y);
    const days = y === null ? base.days : await loadCalendar(base.login, y);
    if (ticket !== latest.current) return;
    setPending(undefined);
    if (!days.length) return setYearError(`GitHub did not send ${y}. Try again in a moment.`);
    const next = press({ ...base, days }, y);
    setEdition(next);
    setSong(next.original);
  }, [base, setSong]);

  useEffect(() => {
    const seen = getStored<string[]>("gp_recent", NONE);
    setStored("gp_recent", [base.login, ...seen.filter((x) => x !== base.login)].slice(0, 6));
  }, [base.login]);
  useEffect(() => {
    if (!startYear || !years.includes(startYear)) return;
    const t = setTimeout(() => void pickYear(startYear), 0);
    return () => clearTimeout(t);
  }, [startYear, years, pickYear]);

  const art = year ? `${p.login} ${year}` : p.login;
  const [palette, setPalette] = useState<Palette>(() => paletteFor(p.login));
  const { complete } = useEggs();
  const kit = KITS.find((k) => k.id === original.kit)!.name;
  const silent = stats.total === 0;

  const [sharing, setSharing] = useState(false);
  const openShare = () => {
    d.deck.stop();
    setSharing(true);
  };
  const what = unit(p, stats.total);
  const caption = silent ? `${p.login}'s GitHub, pressed on vinyl.` : `${p.login}'s ${year ?? "year"} on GitHub has a beat: ${fmtNum(stats.total)} ${what} on ${plural(stats.activeDays, "day")}, loudest on ${WEEKDAYS[stats.loudest]}s. What does yours sound like?`;
  const song = d.song;
  const makePainter = useCallback((format: FormatId) => {
    const lines = stats.total
      ? [
          `${fmtNum(stats.total)} ${what} on ${plural(stats.activeDays, "day")}`,
          `Loudest on ${WEEKDAYS[stats.loudest]}s, at ${song.bpm} BPM`,
          stats.longest && stats.longest.length > 1 ? `Longest run: ${stats.longest.length} days` : "",
        ].filter(Boolean)
      : ["A silent year"];
    return profilePainter({ art, name: year ? `${p.name}, ${year}` : p.name, palette, song, lines }, format);
  }, [p.name, art, year, palette, song, stats, what]);

  const tabs = ["Cover", "Beat", "Notes", ...(p.repos.some((r) => !r.fork) ? ["Tracks"] : []), "Fixes", ...(p.commits.length ? ["Standup"] : []), "Open mic", "Take home", "Hidden"];

  return (
    <Shell palette={palette} tabs={tabs} center={<PlayButton d={d} label="Play" round />}>
      <section className="cover">
        <div className="pack">
          <Vinyl name={art} palette={palette} speed={d.playing ? original.bpm / 110 : 0} />
          <Sleeve className="sleeve" name={art} palette={palette} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="avatar" src={`${p.avatar}${p.avatar.includes("?") ? "&" : "?"}s=200`} alt="" />
        </div>
        <div className="who">
          <h1 className="fat">{p.name}</h1>
          <p className="handle"><a href={`https://github.com/${p.login}`}>@{p.login}</a></p>
          {p.bio && <p className="bio">{p.bio}</p>}
          <p className="facts">
            <span>{plural(p.followers, "follower")}</span>
            <span>{plural(stats.stars, "star")}</span>
            {p.location && <span>{p.location}</span>}
            <span>Since {p.createdAt.slice(0, 4)}</span>
            {p.blog && <a href={p.blog} rel="nofollow noopener">{p.blog.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a>}
          </p>
          <div className="go">
            <PlayButton d={d} label={year ? `Play ${year}` : "Play the year"} />
            <button className="btn big" onClick={openShare}>Share it</button>
            <div className="inks" role="group" aria-label="Pressing colour">
              {[...PALETTES, ...(complete ? [GOLD] : [])].map((x) => (
                <button key={x.id} className="ink" style={{ background: `linear-gradient(135deg, ${x.bg} 50%, ${x.a} 50%)` }} aria-pressed={x.id === palette.id} aria-label={x.name} title={x.name} onClick={() => setPalette(x)} />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="band deep" aria-labelledby="seq">
        <div className="head">
          <div>
            <h2 id="seq" className="fat title">{silent ? (year ? `${year} was silent` : "A silent year") : year ? `${year} on repeat` : "The year on repeat"}</h2>
            <p className="lede">
              {silent
                ? `No public contributions ${year ? `in ${year}` : "in the last twelve months"}, so this one is blank. Draw your own beat.`
                : `Each column is a week and each row is a weekday. Busier days hit harder, and long breaks are skipped. ${original.bpm} BPM because ${p.login} showed up on ${stats.activeDays} days. ${kit} kit${stats.languages[0] ? ` for ${stats.languages[0].name}` : ""}.`}
              {!p.calendar && !silent && " GitHub has no contribution calendar for this account, so this is built from its public commits and pushes."}
            </p>
          </div>
        </div>
        {years.length > 1 && (
          <div className="years" role="group" aria-label="Pick a year">
            {[null, ...years].map((y) => (
              <button key={y ?? "now"} className="year" aria-pressed={year === y} aria-busy={pending === y} onClick={() => pickYear(y)}>
                <Sleeve name={y ? `${p.login} ${y}` : p.login} palette={palette} />
                {y ?? "Now"}
              </button>
            ))}
          </div>
        )}
        <p role="status" className={yearError ? "oops" : "sr"}>{yearError || (pending ? `Loading ${pending}` : "")}</p>
        <Sequencer d={d} original={original} days={p.days} name={year ? `${p.login}-${year}` : p.login} />
      </section>

      <LinerNotes p={p} s={stats} year={year} />
      <Tracklist repos={p.repos} total={p.publicRepos} />
      <Soundcheck p={p} />
      {p.commits.length > 0 && <Standup p={p} />}
      <OpenMic languages={stats.languages.map((l) => l.name)} />
      <TakeHome p={p} palette={palette} onShare={openShare} />
      {sharing && (
        <ShareSheet
          onClose={() => setSharing(false)} title="Share the record" caption={caption} path={`/pulse/${p.login}${year ? `?year=${year}` : ""}`} filename={`${p.login}-${year ?? "gitpulse"}`}
          makePainter={makePainter} parts={[{ song: d.song, gain: 1, muted: d.deck.muted }]} steps={clipSteps([d.song.grid])} bpm={d.song.bpm}
        />
      )}
    </Shell>
  );
}

/* ---------------------------------------------------------------- Liner notes */

function LinerNotes({ p, s, year }: { p: Profile; s: Stats; year: number | null }) {
  const local = useMounted();
  const hours = useMemo(() => {
    const h = Array(24).fill(0) as number[];
    p.commits.forEach((c) => h[local ? new Date(c.date).getHours() : new Date(c.date).getUTCHours()]++);
    return h;
  }, [p.commits, local]);
  const peak = hours.indexOf(Math.max(...hours));
  const night = p.commits.length ? hours.slice(0, 5).reduce((a, b) => a + b, 0) / p.commits.length : 0;
  const shades = ["var(--a)", "var(--c)", "var(--deep)", "var(--b)", "var(--pale)"];
  const langs = s.languages.slice(0, 5);

  return (
    <section className="band" aria-labelledby="notes">
      <h2 id="notes" className="fat title" style={{ marginBottom: "0.7em" }}>Liner notes</h2>
      <div className="notes">
        <div>
          {s.total > 0 ? (
            <>
              <p className="big">
                <strong>{fmtNum(s.total)}</strong> {unit(p, s.total)}{year ? ` in ${year}` : ""} across <strong>{fmtNum(s.activeDays)}</strong> {s.activeDays === 1 ? "day" : "days"}.{" "}
                {WEEKDAYS[s.loudest]}s are loudest, {WEEKDAYS[s.quietest]}s are quietest.
              </p>
              {s.best && (
                <p className="big">
                  The biggest day was <strong>{fmtDay(s.best.date)}</strong> with <strong>{fmtNum(s.best.count)}</strong>.
                  {s.longest && s.longest.length > 1 && <> The longest run was <strong>{s.longest.length} days</strong>, {fmtDay(s.longest.from)} to {fmtDay(s.longest.to)}.</>}
                </p>
              )}
              <p className="big">
                {!year && s.current > 1 ? <>On a <strong>{s.current}-day</strong> run right now. </> : null}
                {s.weekendShare > 0.3 ? "Weekends are for shipping, apparently." : s.weekendShare < 0.1 ? "Weekends stay mostly quiet." : `Weekends carry ${Math.round(s.weekendShare * 100)}% of the work.`}
              </p>
            </>
          ) : <p className="big">Nothing public in {year ?? "the last year"}. Private work does not show up here unless it is turned on in GitHub profile settings.</p>}
        </div>
        {p.commits.length > 0 && (
          <figure className="clock">
            <svg viewBox="-170 -150 340 300" role="img" aria-label={`Commits by hour. Busiest at ${peak}:00.`}>
              <circle r="118" fill="var(--text)" />
              {hours.map((v, h) => {
                const len = v ? 10 + 56 * (v / hours[peak]) : 4;
                const w = v ? 10 : 4;
                return <rect key={h} x={-w / 2} y={-46 - len} width={w} height={len} rx={w / 2} fill={h === peak ? "var(--b)" : "var(--a)"} transform={`rotate(${h * 15})`}><title>{`${h}:00, ${plural(v, "commit")}`}</title></rect>;
              })}
              <circle r="36" fill="var(--a)" /><circle r="6" fill="var(--page)" />
              {[0, 6, 12, 18].map((h) => (
                <text key={h} x={143 * Math.sin((h * Math.PI) / 12)} y={-134 * Math.cos((h * Math.PI) / 12) + 5} textAnchor="middle">{h}:00</text>
              ))}
            </svg>
            <figcaption>
              Most commits land around {peak}:00 {local ? "your time" : "UTC"}{night > 0.25 ? ", and a lot of them after midnight" : ""}. From the last {p.commits.length} public commits.
            </figcaption>
          </figure>
        )}
      </div>
      {langs.length > 0 && (
        <ul className="langs" aria-label="Languages by number of repos">
          {langs.map((l, i) => (
            <li key={l.name} style={{ flex: `${Math.max(l.share, 0.1) * 100} 1 0`, background: shades[i], color: i < 3 ? "var(--pale)" : "var(--ink)" }}>
              {l.name}<span>{plural(l.count, "repo")}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- Tracklist */

const VIEWS = {
  hits: { label: "Hits", sort: (a: Repo, b: Repo) => b.stars - a.stars || (a.pushedAt < b.pushedAt ? 1 : -1) },
  fresh: { label: "Latest", sort: (a: Repo, b: Repo) => (a.pushedAt < b.pushedAt ? 1 : -1) },
  deep: { label: "Deep cuts", sort: (a: Repo, b: Repo) => (a.pushedAt > b.pushedAt ? 1 : -1) },
} as const;

function Tracklist({ repos, total }: { repos: Repo[]; total: number }) {
  const [view, setView] = useState<keyof typeof VIEWS>("hits");
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const own = useMemo(() => repos.filter((r) => !r.fork), [repos]);
  const list = useMemo(() => [...own].sort(VIEWS[view].sort), [own, view]);
  if (!own.length) return null;
  const shown = all ? list : list.slice(0, 10);
  return (
    <section className="band b" aria-labelledby="tracks">
      <div className="head">
        <div>
          <h2 id="tracks" className="fat title">Tracklist</h2>
          <p className="lede">{plural(own.length, "original repo")}{total > repos.length ? `, from the ${repos.length} most recently pushed` : ""}. Forks left out.</p>
        </div>
        <div className="picks" role="group" aria-label="Order">
          {Object.entries(VIEWS).map(([k, v]) => (
            <button key={k} className="pick" aria-pressed={view === k} onClick={() => setView(k as keyof typeof VIEWS)}>{v.label}</button>
          ))}
        </div>
      </div>
      <ol>
        {shown.map((r, i) => (
          <li key={r.fullName} className="track">
            <button aria-expanded={open === r.fullName} onClick={() => setOpen(open === r.fullName ? null : r.fullName)}>
              <span className="no fat">{i + 1}</span>
              <Sleeve name={r.fullName} />
              <span style={{ minWidth: 0 }}>
                <strong>{r.name}</strong>
                <em>{r.description ?? "No description"}</em>
              </span>
              <span className="lang">{r.language}</span>
              <span className="num">{plural(r.stars, "star")}</span>
              <span className="when" suppressHydrationWarning>{r.archived ? "Archived" : ago(r.pushedAt)}</span>
            </button>
            {open === r.fullName && <Inside r={r} />}
          </li>
        ))}
      </ol>
      {list.length > 10 && <button className="btn" style={{ marginTop: 28 }} onClick={() => setAll(!all)}>{all ? "Show the top 10" : `Show all ${list.length}`}</button>}
    </section>
  );
}

function Inside({ r }: { r: Repo }) {
  const [langs, setLangs] = useState<[string, number][] | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    let live = true;
    gh(`/repos/${r.fullName}/languages`)
      .then((x) => (x.ok ? x.json() : {}))
      .then((x: Record<string, number>) => live && setLangs(Object.entries(x).slice(0, 5)))
      .catch(() => live && setLangs([]));
    return () => { live = false; };
  }, [r.fullName]);
  const sum = langs?.reduce((s, [, v]) => s + v, 0) ?? 0;
  const shades = ["var(--a)", "var(--c)", "var(--ink)", "var(--bg)", "var(--pale)"];
  return (
    <div className="inside">
      {r.description && <span style={{ fontSize: "1.1rem" }}>{r.description}</span>}
      {sum > 0 && (
        <div>
          <div className="split" aria-hidden="true">{langs!.map(([n, v], i) => <div key={n} style={{ flex: Math.max(v / sum, 0.01), background: shades[i] }} />)}</div>
          <div className="key" style={{ marginTop: 10 }}>{langs!.map(([n, v], i) => <span key={n}><i style={{ background: shades[i] }} />{n} {v / sum < 0.01 ? "under 1" : Math.round((v / sum) * 100)}%</span>)}</div>
        </div>
      )}
      <span suppressHydrationWarning>
        Started {ago(r.createdAt)}. {plural(r.forks, "fork")}, {plural(r.issues, "open issue or PR", "open issues and PRs")}, {r.license && r.license !== "NOASSERTION" ? `${r.license} license` : r.license ? "custom license" : "no license"}.
      </span>
      <div className="acts">
        <a className="btn" href={r.url}>Open repo</a>
        {r.homepage && <a className="btn" href={r.homepage} rel="nofollow noopener">Live site</a>}
        <button className="btn" onClick={async () => setCopied(await copyText(`git clone ${r.url}.git`))}>{copied ? "Copied" : "Copy git clone"}</button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Soundcheck */

function Soundcheck({ p }: { p: Profile }) {
  const checks = useMemo(() => soundcheck(p), [p]);
  const todo = checks.filter((c) => !c.passed);
  const done = checks.filter((c) => c.passed);
  return (
    <section className="band c" aria-labelledby="check">
      <div className="head">
        <div>
          <h2 id="check" className="fat title">{todo.length ? `${plural(todo.length, "thing")} to fix` : "Sounds perfect"}</h2>
          <p className="lede">
            {todo.length ? "What a visitor or a recruiter would trip over, most useful first. If this is your profile, each link opens the repo or settings page to change." : "Every check passed. Go make something."}
          </p>
        </div>
      </div>
      <ul className="checks">
        {todo.map((c, i) => (
          <li key={c.id} className="check">
            <svg viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="27" fill="var(--b)" /><rect x="24" y="5" width="6" height="22" rx="3" fill="var(--ink)" transform={`rotate(${-130 + i * 34} 27 27)`} /></svg>
            <div>
              <h3>{c.title}</h3>
              <p>{c.why}</p>
              <div className="fix">{c.fixes.map((f) => <a key={f.url} href={f.url}>{f.label}</a>)}</div>
            </div>
          </li>
        ))}
      </ul>
      {done.length > 0 && todo.length > 0 && <p className="passed">Already good: {done.map((c) => c.title.toLowerCase()).join(", ")}.</p>}
    </section>
  );
}

/* ---------------------------------------------------------------- Standup */

function Standup({ p }: { p: Profile }) {
  const [span, setSpan] = useState(7);
  const [copied, setCopied] = useState(false);
  const s = useMemo(() => standup(p.commits, span), [p.commits, span]);
  const words = useMemo(() => topWords(p.commits), [p.commits]);
  const max = words[0]?.count ?? 1;
  return (
    <section className="band" aria-labelledby="stand">
      <div className="head">
        <div>
          <h2 id="stand" className="fat title">Standup, written</h2>
          <p className="lede">The latest public commits across every repo, up to 100, grouped and ready to paste into Slack or a changelog.</p>
        </div>
        <div className="picks" role="group" aria-label="Period">
          {[[1, "Last day"], [7, "Week"], [30, "Month"], [90, "Quarter"]].map(([n, l]) => (
            <button key={n} className="pick" aria-pressed={span === n} onClick={() => { setSpan(n as number); setCopied(false); }}>{l}</button>
          ))}
        </div>
      </div>
      <div className="two">
        <div suppressHydrationWarning>
          {s.count ? (
            <>
              <div className="log" tabIndex={0} role="region" aria-label="Commits">
                {s.repos.map((g) => (
                  <div key={g.repo}>
                    <h3>{g.repo}</h3>
                    <ul>{g.items.map((c) => <li key={c.sha}><a href={c.url}>{c.message}</a></li>)}</ul>
                  </div>
                ))}
              </div>
              <button className="btn" style={{ marginTop: 24 }} onClick={async () => setCopied(await copyText(s.markdown))}>{copied ? "Copied" : `Copy ${plural(s.count, "commit")} as Markdown`}</button>
            </>
          ) : <p style={{ fontSize: "1.2rem" }}>No public commits in this stretch. Try a longer one.</p>}
        </div>
        {words.length > 3 && (
          <div>
            <h3 style={{ marginBottom: 12 }}>Most sung lyrics, from commit messages</h3>
            <p className="words fat">
              {words.map((w, i) => <span key={w.word} title={plural(w.count, "commit")} style={{ fontSize: `${1.05 + 2.7 * (w.count / max)}rem`, opacity: i % 3 === 2 ? 0.75 : 1 }}>{w.word}</span>)}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Open mic */

interface Gig { id: number; title: string; url: string; repo: string; comments: number; created: string }

function OpenMic({ languages }: { languages: string[] }) {
  const options = useMemo(() => [...new Set([...languages.slice(0, 5), "TypeScript", "Python", "Go", "Rust"])].slice(0, 6), [languages]);
  const [lang, setLang] = useState(options[0]);
  const [near, setNear] = useState(false);
  const [data, setData] = useState<Record<string, Gig[] | "error">>({});
  const box = useRef<HTMLElement>(null);
  const gigs = data[lang];

  useEffect(() => {
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setNear(true), { rootMargin: "300px" });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near || gigs) return;
    let live = true;
    const since = new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10);
    const q = `is:issue is:open no:assignee archived:false label:"good first issue" language:"${lang}" created:>${since}`;
    gh(`/search/issues?q=${encodeURIComponent(q)}&sort=created&order=desc&per_page=40`)
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const body = await r.json();
        const seen = new Set<string>();
        const list: Gig[] = [];
        for (const it of body.items as { id: number; title: string; html_url: string; repository_url: string; comments: number; created_at: string }[]) {
          const repo = it.repository_url.split("/repos/")[1];
          // One per repo, so a single project cannot fill the whole bill.
          if (seen.has(repo) || list.length === 7) continue;
          seen.add(repo);
          list.push({ id: it.id, title: it.title, url: it.html_url, repo, comments: it.comments, created: it.created_at });
        }
        if (live) setData((d) => ({ ...d, [lang]: list }));
      })
      .catch(() => live && setData((d) => ({ ...d, [lang]: "error" })));
    return () => { live = false; };
  }, [near, lang, gigs]);

  return (
    <section className="band deep" aria-labelledby="mic" ref={box}>
      <div className="head">
        <div>
          <h2 id="mic" className="fat title">Open mic</h2>
          <p className="lede">Fresh beginner-friendly issues that nobody has claimed, in languages {languages.length ? "this account already writes" : "people use a lot"}.</p>
        </div>
        <div className="picks" role="group" aria-label="Language">
          {options.map((l) => <button key={l} className="pick" aria-pressed={lang === l} onClick={() => setLang(l)}>{l}</button>)}
        </div>
      </div>
      {!gigs && <p>Looking for open issues…</p>}
      {gigs === "error" && <p>GitHub is not answering searches right now. <button className="link" onClick={() => setData((d) => { const n = { ...d }; delete n[lang]; return n; })}>Try again</button></p>}
      {Array.isArray(gigs) && (gigs.length ? (
        <ul className="gigs">
          {gigs.map((g) => (
            <li key={g.id}><a href={g.url}><strong>{g.title}</strong><span>{ago(g.created)}</span><span>{g.repo}</span><span>{g.comments ? plural(g.comments, "comment") : "No replies yet"}</span></a></li>
          ))}
        </ul>
      ) : <p>No unclaimed {lang} issues in the last 45 days. Try another language.</p>)}
    </section>
  );
}

/* ---------------------------------------------------------------- Take it home */

function TakeHome({ p, palette, onShare }: { p: Profile; palette: Palette; onShare: () => void }) {
  const mounted = useMounted();
  const [copied, setCopied] = useState("");
  const origin = mounted ? location.origin : "";
  const card = `/api/card/${p.login}?ink=${palette.id}`;
  const copy = async (what: string, text: string) => {
    if (await copyText(text)) setCopied(what);
  };
  return (
    <section className="band b" aria-labelledby="take">
      <div className="home">
        <div>
          <h2 id="take" className="fat title">Take it home</h2>
          <p className="lede">Put the record on your profile README. It keeps spinning there and picks up new contributions by itself.</p>
          <div className="acts">
            <button className="btn" onClick={() => copy("md", `[![${p.login} on GitPulse](${origin}${card})](${origin}/pulse/${p.login})`)}>{copied === "md" ? "Copied" : "Copy README card"}</button>
            <button className="btn" onClick={onShare}>Make a video or image</button>
            <button className="btn" onClick={() => copy("link", `${origin}/pulse/${p.login}`)}>{copied === "link" ? "Copied" : "Copy link"}</button>
          </div>
          <p className="lede"><a href={`/compare?a=${p.login}`} className="link">Challenge {p.login} to a clash</a></p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card} alt={`README card for ${p.login}`} width={840} height={280} loading="lazy" />
      </div>
    </section>
  );
}
