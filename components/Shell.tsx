"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { cleanName, isValidName } from "@/lib/github";
import { PALETTES, paletteVars, type Palette } from "@/lib/palettes";
import { useStored } from "@/lib/store";
import { RecordMark } from "./Art";
import { EGGS, useEggs } from "./Eggs";

export function SearchBox({ small = false, onDone }: { small?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const { run } = useEggs();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const id = useId();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        if (!value.trim()) return setError("Type a username first.");
        if (run(value)) {
          onDone?.();
          return setValue("");
        }
        const pair = value.split(/\s+(?:vs\.?|v|x)\s+/i).map(cleanName);
        if (pair.length === 2 && pair.every(isValidName)) {
          onDone?.();
          return router.push(`/compare?a=${pair[0]}&b=${pair[1]}`);
        }
        const name = cleanName(value);
        if (!isValidName(name)) return setError("GitHub usernames only use letters, numbers and single hyphens.");
        onDone?.();
        router.push(`/pulse/${name}`);
      }}
    >
      <div className={small ? "search small" : "search"}>
        <label className="sr" htmlFor={id}>GitHub username</label>
        <input id={id} value={value} onChange={(e) => setValue(e.target.value)} placeholder={small ? "Username" : "GitHub username"} autoComplete="off" autoCapitalize="none" spellCheck={false} />
        <button type="submit">{small ? "Play" : "Play it"}</button>
      </div>
      {error && <p className="oops" role="alert">{error}</p>}
    </form>
  );
}

let taps: number[] = [];
let flicks: number[] = [];

const TABS = {
  home: <><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="3.2" fill="var(--deep)" /></>,
  clash: <><circle cx="8" cy="12" r="7" /><circle cx="17" cy="12" r="6" opacity=".55" /></>,
  crate: <><path d="M5 3h14v3H5z" opacity=".55" /><path d="M3 8h18v13H3z" /></>,
  find: <path d="M10 2a8 8 0 1 0 4.900 14.300l5 5 2.200-2.200-5-5A8 8 0 0 0 10 2zm0 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10z" />,
};
const Icon = ({ id }: { id: keyof typeof TABS }) => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{TABS[id]}</svg>;

interface ShellProps {
  palette?: Palette;
  children: React.ReactNode;
  /** One name per section, footer included. On phones the page becomes a swipeable pager. */
  tabs?: string[];
  /** Goes in the middle of the phone tab bar. */
  center?: React.ReactNode;
}

export function Shell({ palette = PALETTES[0], children, tabs, center }: ShellProps) {
  const path = usePathname();
  const { found, find, blow } = useEggs();
  const [lights, setLights] = useStored<string>("gp_lamp", "on");
  const [hint, setHint] = useState("");
  const [page, setPage] = useState(0);
  const main = useRef<HTMLElement>(null);
  const chips = useRef<HTMLElement>(null);
  const finder = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    // Moves the strip itself; scrollIntoView would also drag the pager.
    const strip = chips.current;
    const chip = strip?.children[page] as HTMLElement | undefined;
    if (strip && chip) strip.scrollTo({ left: chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
  }, [page]);

  useEffect(() => {
    if (lights === "off") document.documentElement.dataset.lights = "off";
    else delete document.documentElement.dataset.lights;
  }, [lights]);

  const footer = (
    <footer className="foot">
      <div>
        <h2 className="fat">GitPulse</h2>
        <small>
          Made by <a href="https://github.com/Sreyaaas">Sreyas Sai</a> from public GitHub data. The code is{" "}
          <a href="https://github.com/Sreyaaas/GitPulse">open</a>. Not affiliated with GitHub.
        </small>
      </div>
      <div>
        <h2 className="fat" style={{ marginBottom: 16 }}>{found.length} of {EGGS.length} hidden tracks</h2>
        <div className="slots">
          {EGGS.map((e, i) => {
            const got = found.includes(e.id);
            const text = got ? `Found: ${e.name}` : e.hint;
            return (
              <button key={e.id} className={got ? "slot got" : "slot"} aria-label={`Hidden track ${i + 1}. ${text}`}
                onClick={() => setHint(text)} onPointerEnter={() => setHint(text)} onFocus={() => setHint(text)} />
            );
          })}
        </div>
        <p className="hint">{hint || "Pick a slot for a hint."}</p>
      </div>
    </footer>
  );

  return (
    <div className={tabs ? "scope paged" : "scope"} style={paletteVars(palette)}>
      <header className="top">
        <Link
          href="/" className="logo fat"
          onClick={() => {
            const t = Date.now();
            taps = [...taps.filter((x) => t - x < 2600), t];
            if (taps.length < 5) return;
            taps = [];
            const c = document.documentElement.classList;
            document.documentElement.style.setProperty("--sy", `${scrollY}px`);
            c.add("flipped");
            setTimeout(() => c.remove("flipped"), 4200);
            find("flip");
          }}
        >
          <RecordMark />GitPulse
        </Link>
        <nav aria-label="Main">
          <Link href="/compare" aria-current={path === "/compare" ? "page" : undefined}>Clash</Link>
          <Link href="/crate" aria-current={path === "/crate" ? "page" : undefined}>Crate</Link>
        </nav>
        <div className="push">
          {path !== "/" && <SearchBox small />}
          <button className="lights" onClick={() => {
            setLights(lights === "off" ? "on" : "off");
            const t = Date.now();
            flicks = [...flicks.filter((x) => t - x < 4000), t];
            if (flicks.length < 6) return;
            flicks = [];
            blow();
          }}>
            {lights === "off" ? "Lights on" : "Lights off"}
          </button>
        </div>
      </header>
      {tabs && (
        <nav className="chips" aria-label="Sections" ref={chips}>
          {tabs.map((t, i) => (
            <button key={t} aria-current={page === i ? "true" : undefined} onClick={() => main.current?.scrollTo({ left: i * main.current.clientWidth, behavior: "smooth" })}>{t}</button>
          ))}
        </nav>
      )}
      <main ref={main} onScroll={(e) => {
        const m = e.currentTarget;
        if (tabs && e.target === m && m.clientWidth) setPage(Math.round(m.scrollLeft / m.clientWidth));
      }}>
        {children}
        {tabs && footer}
      </main>
      {!tabs && footer}
      <nav className="tabbar" aria-label="Main, phone">
        <Link href="/" aria-current={path === "/" ? "page" : undefined}><Icon id="home" />Home</Link>
        <Link href="/compare" aria-current={path === "/compare" ? "page" : undefined}><Icon id="clash" />Clash</Link>
        {center}
        <Link href="/crate" aria-current={path === "/crate" ? "page" : undefined}><Icon id="crate" />Crate</Link>
        <button onClick={() => finder.current?.showModal()}><Icon id="find" />Find</button>
      </nav>
      <dialog className="finder" ref={finder} aria-label="Find a developer" onClick={(e) => e.target === e.currentTarget && finder.current?.close()}>
        <div>
          <p className="fat">Who are we playing?</p>
          <SearchBox onDone={() => finder.current?.close()} />
          <button className="link" onClick={() => finder.current?.close()}>Close</button>
        </div>
      </dialog>
    </div>
  );
}
