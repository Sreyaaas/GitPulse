"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { analyze, fmtNum, toSong } from "@/lib/analyze";
import { Deck, audio, clipSteps } from "@/lib/audio";
import { cleanName, isValidName, type LoadResult, type Profile } from "@/lib/github";
import { PALETTES, paletteFor, paletteVars } from "@/lib/palettes";
import { clashPainter, type FormatId } from "@/lib/shareArt";
import { PlayIcon, Vinyl } from "./Art";
import { useEggs } from "./Eggs";
import { useProfile } from "./Gate";
import { ShareSheet } from "./ShareSheet";
import { Shell } from "./Shell";
import { Loading, Lost } from "./States";

export function ClashForm({ a = "", b = "" }: { a?: string; b?: string }) {
  const router = useRouter();
  const [l, setL] = useState(a);
  const [r, setR] = useState(b);
  const [error, setError] = useState("");
  return (
    <form
      className="vsform"
      onSubmit={(e) => {
        e.preventDefault();
        const [x, y] = [cleanName(l), cleanName(r)];
        if (!isValidName(x) || !isValidName(y)) return setError("Enter two GitHub usernames.");
        router.push(`/compare?a=${x}&b=${y}`);
      }}
    >
      <label className="sr" htmlFor="left">Left deck</label>
      <input id="left" value={l} onChange={(e) => setL(e.target.value)} placeholder="Left deck" autoComplete="off" autoCapitalize="none" spellCheck={false} />
      <label className="sr" htmlFor="right">Right deck</label>
      <input id="right" value={r} onChange={(e) => setR(e.target.value)} placeholder="Right deck" autoComplete="off" autoCapitalize="none" spellCheck={false} />
      <button className="btn pop" type="submit" style={{ minHeight: 62, fontSize: "1.2rem" }}>Start the clash</button>
      {error && <p className="oops" role="alert">{error}</p>}
    </form>
  );
}

export function ClashGate({ a, b, left, right }: { a: string; b: string; left: LoadResult; right: LoadResult }) {
  const l = useProfile(a, left);
  const r = useProfile(b, right);
  if (!l || !r) return <Loading />;
  if (!l.ok) return <Lost name={a} result={l} />;
  if (!r.ok) return <Lost name={b} result={r} />;
  return <Clash a={l.profile} b={r.profile} />;
}

function rounds(p: Profile) {
  const s = analyze(p);
  return {
    "Contributions this year": s.total,
    "Days shown up": s.activeDays,
    "Longest run, days": s.longest?.length ?? 0,
    "Biggest single day": s.best?.count ?? 0,
    "Stars earned": s.stars,
    "Languages used": s.languages.length,
    Followers: p.followers,
  };
}

function Clash({ a, b }: { a: Profile; b: Profile }) {
  const { find } = useEggs();
  const self = a.login === b.login;
  const pa = paletteFor(a.login);
  // Two records in the same colour would blur together, so the right deck moves to the next one.
  const other = paletteFor(b.login);
  const pb = other.id === pa.id ? PALETTES[(PALETTES.indexOf(pa) + 1) % PALETTES.length] : other;

  const [ra, rb] = useMemo(() => [rounds(a), rounds(b)], [a, b]);
  const names = Object.keys(ra) as (keyof typeof ra)[];
  const wins = names.reduce((w, n) => (ra[n] > rb[n] ? [w[0] + 1, w[1]] : ra[n] < rb[n] ? [w[0], w[1] + 1] : w), [0, 0]);

  const [decks] = useState(() => {
    const [x, y] = [toSong(a, analyze(a)), toSong(b, analyze(b))];
    // Beatmatched: both decks share one tempo and one key.
    const bpm = Math.round((x.bpm + y.bpm) / 2);
    return [new Deck({ ...x, bpm }), new Deck({ ...y, bpm, root: x.root })];
  });
  const [playing, setPlaying] = useState(false);
  const [fade, setFade] = useState(50);

  useEffect(() => {
    if (self) find("mirror");
  }, [self, find]);
  useEffect(() => () => decks.forEach((d) => d.destroy()), [decks]);
  useEffect(() => {
    // Equal-power curve keeps the middle of the fader as loud as the ends.
    const t = (fade / 100) * (Math.PI / 2);
    decks[0].setVolume(Math.cos(t));
    decks[1].setVolume(Math.sin(t));
  }, [fade, decks]);

  const toggle = () => {
    if (playing) decks.forEach((d) => d.stop());
    else {
      const t = audio().currentTime + 0.1;
      decks.forEach((d) => {
        d.seek(0);
        d.play(t);
      });
    }
    setPlaying(!playing);
  };

  const verdict = self ? "You against you. Nobody wins." : wins[0] === wins[1] ? "Dead heat." : `${wins[0] > wins[1] ? a.login : b.login} takes it, ${Math.max(...wins)} to ${Math.min(...wins)}.`;
  const [sharing, setSharing] = useState(false);
  const makePainter = useCallback(
    (f: FormatId) => clashPainter({ verdict, sides: [{ login: a.login, palette: pa }, { login: b.login, palette: pb }] }, f),
    [verdict, a.login, b.login, pa, pb],
  );
  const speed = playing ? decks[0].song.bpm / 110 : 0;

  return (
    <Shell palette={pa}>
      <section className="ring">
        {[{ p: a, pal: pa, o: 1 - Math.max(0, fade - 50) / 80 }, { p: b, pal: pb, o: 1 - Math.max(0, 50 - fade) / 80 }].map(({ p, pal, o }, i) => (
          <div key={i} className="corner" style={paletteVars(pal)}>
            <h2 className="fat"><Link href={`/pulse/${p.login}`}>{p.login}</Link></h2>
            <div style={{ opacity: o }}><Vinyl name={p.login} palette={pal} speed={speed} /></div>
          </div>
        ))}
      </section>
      <section className="fader">
        <button className="play fat" aria-pressed={playing} onClick={toggle}><PlayIcon on={playing} />{playing ? "Stop" : "Play both"}</button>
        <label htmlFor="xf" style={{ fontWeight: 700 }}>Crossfader</label>
        <input id="xf" type="range" min={0} max={100} value={fade} onChange={(e) => setFade(Number(e.target.value))} onDoubleClick={() => setFade(50)}
          aria-valuetext={fade === 50 ? "Both" : fade < 50 ? `Towards ${a.login}` : `Towards ${b.login}`} />
      </section>
      <section className="band">
        <h1 className="fat verdict">{verdict}</h1>
        <button className="btn big" style={{ marginBottom: 40 }} onClick={() => { decks.forEach((d) => d.stop()); setPlaying(false); setSharing(true); }}>Share the result</button>
        {names.map((n) => {
          const max = Math.max(ra[n], rb[n], 1);
          const side = (v: number, o: number, c: string) => (
            <div className="side">
              <div className="bar" style={{ width: `${(v / max) * 78}%`, background: c, opacity: v >= o ? 1 : 0.55 }} />
              <span className="fat">{fmtNum(v)}</span>
            </div>
          );
          return (
            <div key={n} className="round">
              {side(ra[n], rb[n], "var(--a)")}
              <span className="name">{n}</span>
              {side(rb[n], ra[n], "var(--c)")}
            </div>
          );
        })}
      </section>
      <section className="band deep">
        <h2 className="fat title">Rematch</h2>
        <ClashForm a={a.login} b={b.login} />
      </section>
      {sharing && (
        <ShareSheet
          onClose={() => setSharing(false)} title="Share the clash" path={`/compare?a=${a.login}&b=${b.login}`} filename={`${a.login}-vs-${b.login}`}
          caption={`${a.login} vs ${b.login} on GitPulse: ${verdict} Who would you put on the decks?`}
          makePainter={makePainter} parts={decks.map((d) => ({ song: d.song, gain: 0.72 }))} bpm={decks[0].song.bpm}
          steps={clipSteps(decks.map((d) => d.song.grid))}
        />
      )}
    </Shell>
  );
}
