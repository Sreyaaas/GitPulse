"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ago, daysSince, fmtNum, plural } from "@/lib/analyze";
import { blip } from "@/lib/audio";
import { CRATE_LANGS, SPANS, loadCrate } from "@/lib/crate";
import type { Repo } from "@/lib/github";
import { PALETTES, paletteFor } from "@/lib/palettes";
import { useStored } from "@/lib/store";
import { Sleeve } from "./Art";
import { Shell } from "./Shell";

const EMPTY: Pick<Repo, "fullName" | "url">[] = [];

export function CrateView({ initial, lang, span }: { initial: Repo[] | null; lang: string; span: number }) {
  const [retried, setRetried] = useState<Repo[] | null | undefined>(undefined);
  const [i, setI] = useState(0);
  const [bag, setBag] = useStored("gp_bag", EMPTY);
  const drag = useRef<{ x: number; id: number } | null>(null);
  const repos = initial ?? retried;

  useEffect(() => {
    if (initial) return;
    let live = true;
    loadCrate(lang, span).then((r) => live && setRetried(r));
    return () => { live = false; };
  }, [initial, lang, span]);

  const count = repos?.length ?? 0;
  const go = useCallback((by: number) => {
    setI((v) => {
      const n = Math.max(0, Math.min(count - 1, v + by));
      if (n !== v) blip(n);
      return n;
    });
  }, [count]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,[role=dialog]")) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go]);

  const r = repos?.[i];
  const kept = !!r && bag.some((b) => b.fullName === r.fullName);
  const href = (l: string, s: number) => `/crate?${new URLSearchParams({ ...(l ? { lang: l } : {}), days: String(s) })}`;

  return (
    <Shell palette={r ? paletteFor(r.fullName) : PALETTES[1]}>
      <section style={{ padding: "clamp(16px,3vw,40px) var(--gut) 24px" }}>
        <div className="head" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="fat title">Dig the crate</h1>
            <p className="lede">The most starred new repos on GitHub. Swipe, or use the left and right arrow keys.</p>
          </div>
          <nav className="picks" aria-label="Released in">
            {SPANS.map((s) => <Link key={s.days} className="pick" style={{ textDecoration: "none", lineHeight: "36px" }} aria-current={span === s.days ? "page" : undefined} href={href(lang, s.days)}>{s.label}</Link>)}
          </nav>
        </div>
        <nav className="picks" aria-label="Language" style={{ marginTop: 16 }}>
          {["", ...CRATE_LANGS].map((l) => <Link key={l} className="pick" style={{ textDecoration: "none", lineHeight: "36px" }} aria-current={lang === l ? "page" : undefined} href={href(l, span)}>{l || "Everything"}</Link>)}
        </nav>
      </section>

      {r && repos ? (
        <section className="dig">
          <div
            className="bin"
            onPointerDown={(e) => { drag.current = { x: e.clientX, id: e.pointerId }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => {
              if (!drag.current) return;
              const dx = e.clientX - drag.current.x;
              if (Math.abs(dx) > 70) { go(dx < 0 ? 1 : -1); drag.current.x = e.clientX; }
            }}
            onPointerUp={(e) => { if (drag.current && Math.abs(e.clientX - drag.current.x) < 6) go(1); drag.current = null; }}
            onPointerCancel={() => (drag.current = null)}
          >
            {repos.map((x, k) => {
              const d = k - i;
              if (d < -2 || d > 6) return null;
              const t = d < 0 ? `translateY(${70 + d * -14}%) rotateX(-74deg)` : `translateY(${d * -8.4}%) scale(${1 - d * 0.052}) rotate(${d ? ((k * 37) % 5) - 2 : 0}deg)`;
              return <div key={x.fullName} className="rec" aria-hidden="true" style={{ transform: t, zIndex: 50 - d, opacity: d < 0 || d > 5 ? 0 : 1 }}><Sleeve name={x.fullName} /></div>;
            })}
          </div>
          <div className="rec-info">
            <p style={{ fontWeight: 700 }}>{i + 1} of {count}</p>
            <h2 className="fat">{r.name}</h2>
            <p style={{ fontWeight: 600, marginTop: 8 }}>by <Link href={`/pulse/${r.fullName.split("/")[0]}`} prefetch={false}>{r.fullName.split("/")[0]}</Link></p>
            <p className="desc">{r.description ?? "No description. Mysterious."}</p>
            <p className="facts" style={{ marginTop: 0 }} suppressHydrationWarning>
              <span>{plural(r.stars, "star")}</span>
              <span>About {fmtNum(Math.round(r.stars / Math.max(1, daysSince(r.createdAt))))} a day</span>
              {r.language && <span>{r.language}</span>}
              <span>Made {ago(r.createdAt)}</span>
            </p>
            <div className="go">
              <button className="btn" onClick={() => go(-1)} disabled={i === 0}>Back</button>
              <button className="btn" onClick={() => go(1)} disabled={i === count - 1}>Next</button>
              <a className="btn pop" href={r.url}>Open repo</a>
              <button className="link" aria-pressed={kept} onClick={() => setBag(kept ? bag.filter((b) => b.fullName !== r.fullName) : [{ fullName: r.fullName, url: r.url }, ...bag])}>{kept ? "Take out of bag" : "Put in bag"}</button>
            </div>
          </div>
        </section>
      ) : (
        <section className="lost">
          <p style={{ fontSize: "1.4rem" }}>{!initial && retried === undefined ? "Unpacking the crate…" : repos ? "Nothing new here in this stretch. Try a longer one." : "GitHub is not answering searches right now. Wait a minute, then reload."}</p>
        </section>
      )}

      {bag.length > 0 && (
        <section className="band deep">
          <h2 className="fat title" style={{ marginBottom: 28 }}>Your bag</h2>
          <div className="bag">{bag.map((b) => <a key={b.fullName} href={b.url}><Sleeve name={b.fullName} />{b.fullName}</a>)}</div>
        </section>
      )}
    </Shell>
  );
}
