"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { airhorn, jingle } from "@/lib/audio";
import { getStored, setStored, useStored } from "@/lib/store";
import { RecordMark } from "./Art";

export const EGGS = [
  { id: "disco", name: "Disco inferno", hint: "Up, up, down, down. You know the rest." },
  { id: "force", name: "Pushed with force", hint: "The search box speaks git. Some pushes are harder than others." },
  { id: "wipe", name: "Everything must go", hint: "Type the command nobody should ever type." },
  { id: "blame", name: "Whodunnit", hint: "Production is down. Ask git who did it." },
  { id: "vim", name: "Escape room", hint: "Open the editor nobody can leave." },
  { id: "stash", name: "Nothing to see here", hint: "Hide the mess before your manager walks past." },
  { id: "horn", name: "Resident DJ", hint: "Scratch a record back and forth like you mean it." },
  { id: "tape", name: "Power cut", hint: "Hold the space bar, or the play button, while a year is playing." },
  { id: "flip", name: "B-side", hint: "Every record has two sides. Tap the logo five times." },
  { id: "mirror", name: "Shadow boxing", hint: "Enter a clash against yourself." },
  { id: "teapot", name: "Error 418", hint: "It is late. Ask the search box to brew something." },
  { id: "modules", name: "Heaviest object in the universe", hint: "Install a package. Any package." },
  { id: "sandwich", name: "Say please", hint: "The search box will make you lunch, but only if you are root." },
  { id: "final", name: "final_FINAL_v3", hint: "You have changes. Commit to them." },
  { id: "dizzy", name: "Six turns", hint: "Hold on to a record and spin it round and round without letting go." },
  { id: "fuse", name: "Blown fuse", hint: "Leave the light switch alone. Really." },
] as const;
export type EggId = (typeof EGGS)[number]["id"];

type Scene = "disco" | "wipe" | "blame" | "vim" | "teapot" | "modules" | "sandwich" | "final" | "fuse" | null;
interface Api {
  found: string[];
  complete: boolean;
  find: (id: EggId) => void;
  dizzy: () => void;
  /** Too many flicks of the light switch. */
  blow: () => void;
  /** Runs a typed command. Returns false when the text is not one. */
  run: (text: string) => boolean;
}
const Ctx = createContext<Api>({ found: [], complete: false, find: () => {}, dizzy: () => {}, blow: () => {}, run: () => false });
export const useEggs = () => useContext(Ctx);

const NONE: string[] = [];
const KONAMI = "ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a";
const root = () => document.documentElement.classList;

export function EggProvider({ children }: { children: React.ReactNode }) {
  const [found] = useStored<string[]>("gp_tracks", NONE);
  const [scene, setScene] = useState<Scene>(null);
  const [toast, setToast] = useState<{ name: string; n: number; combo: number } | null>(null);
  const streak = useRef({ at: 0, combo: 0 });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = useCallback((fn: () => void, ms: number) => void timers.current.push(setTimeout(fn, ms)), []);

  const find = useCallback((id: EggId) => {
    const have = getStored<string[]>("gp_tracks", NONE);
    if (have.includes(id)) return;
    const next = [...have, id];
    setStored("gp_tracks", next);
    const t = Date.now();
    streak.current = { at: t, combo: t - streak.current.at < 20000 ? streak.current.combo + 1 : 1 };
    setToast({ name: EGGS.find((e) => e.id === id)!.name, n: next.length, combo: streak.current.combo });
    later(jingle, 250);
    later(() => setToast(null), 5200);
  }, [later]);

  const show = useCallback((s: Scene, ms: number) => {
    setScene(s);
    later(() => setScene((cur) => (cur === s ? null : cur)), ms);
  }, [later]);

  const pulseClass = useCallback((name: string, ms: number) => {
    root().add(name);
    later(() => root().remove(name), ms);
  }, [later]);

  const run = useCallback((text: string) => {
    const t = text.trim().toLowerCase().replace(/\s+/g, " ");
    if (/^git push .*(--force|-f)\b/.test(t)) {
      pulseClass("forced", 1500);
      find("force");
    } else if (/^(sudo )?rm -(rf|fr) /.test(t + " ")) {
      pulseClass("wiped", 4600);
      show("wipe", 4600);
      find("wipe");
    } else if (/^git blame\b/.test(t)) {
      show("blame", 2600);
      find("blame");
    } else if (/^(vim?|nvim)\b/.test(t)) {
      setScene("vim");
    } else if (/^git stash pop/.test(t)) {
      root().remove("stashed");
    } else if (/^git stash/.test(t)) {
      pulseClass("stashed", 2600);
      find("stash");
    } else if (/^(brew|make) (a |some )?(coffee|tea)$/.test(t)) {
      show("teapot", 4200);
      find("teapot");
    } else if (/^(npm|pnpm|yarn|bun) (i|install|add|ci)\b/.test(t)) {
      show("modules", 5200);
      find("modules");
    } else if (/^sudo (make me a sandwich|!!)$/.test(t)) {
      show("sandwich", 4200);
      find("sandwich");
    } else if (/^git commit\b/.test(t)) {
      show("final", 4600);
      find("final");
    } else if (/^play disco$/.test(t)) {
      show("disco", 9000);
      airhorn();
      find("disco");
    } else return false;
    return true;
  }, [find, show, pulseClass]);

  useEffect(() => {
    let keys: string[] = [];
    const onKey = (e: KeyboardEvent) => {
      keys = [...keys, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-10);
      if (keys.join() === KONAMI) {
        show("disco", 9000);
        airhorn();
        find("disco");
      }
    };
    window.addEventListener("keydown", onKey);
    console.log("%cYou opened the back of the speaker.", "font:700 20px sans-serif;color:#ee2b1c");
    console.log(`${EGGS.length} hidden tracks are on this site. Hints are at the bottom of every page.`);
    return () => window.removeEventListener("keydown", onKey);
  }, [find, show]);

  const dizzy = useCallback(() => {
    pulseClass("dizzy", 3200);
    find("dizzy");
  }, [pulseClass, find]);
  const blow = useCallback(() => {
    show("fuse", 7000);
    find("fuse");
  }, [show, find]);

  const api = useMemo(() => ({ found, complete: EGGS.every((e) => found.includes(e.id)), find, run, dizzy, blow }), [found, find, run, dizzy, blow]);

  return (
    <Ctx.Provider value={api}>
      {children}
      {scene === "disco" && <Disco />}
      {scene === "teapot" && <Teapot />}
      {scene === "modules" && <div className="boom" aria-hidden="true"><div className="hole-in"><span>node_modules</span></div></div>}
      {scene === "sandwich" && (
        <div className="scene" role="status">
          <div className="lunch" aria-hidden="true">{["#d98a3d", "#7ac74f", "#ee2b1c", "#ffc31f", "#8a3b1e", "#d98a3d"].map((c, i) => <i key={i} style={{ background: c, animationDelay: `${(5 - i) * 0.16}s` }} />)}</div>
          <p className="fat">Okay.</p>
        </div>
      )}
      {scene === "final" && (
        <div className="scene logs" role="status">
          {["fix", "fix again", "actually fix", "final", "final FINAL", "please work"].map((m, i) => <p key={m} className="fat" style={{ animationDelay: `${i * 0.38}s` }}>{m}</p>)}
        </div>
      )}
      {scene === "fuse" && <Fuse />}
      {scene === "blame" && (
        <div className="blame" role="status">
          <p className="fat">It was you.</p>
          <p>100% of these lines, last touched on a Friday at 17:58.</p>
        </div>
      )}
      {scene === "wipe" && (
        <div className="gone" role="status">
          <p className="fat" style={{ fontSize: "clamp(2rem,7vw,5rem)" }}>Well. You did it.</p>
          <p>Restoring from reflog…</p>
        </div>
      )}
      {scene === "vim" && <Vim onExit={() => { setScene(null); find("vim"); }} />}
      <div aria-live="polite">
        {toast && (
          <div className="toast">
            <RecordMark />
            <div>
              {toast.name}
              <span>{toast.n === EGGS.length ? "That is all of them. The Gold pressing is yours." : `Hidden track ${toast.n} of ${EGGS.length}${toast.combo > 1 ? `. Combo x${toast.combo}` : ""}`}</span>
            </div>
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}

function Teapot() {
  return (
    <div className="scene" role="status">
      <svg className="pot" viewBox="0 0 300 220" aria-hidden="true">
        <path d="M225 80q60-10 55 45t-70 50" fill="none" stroke="#ffc31f" strokeWidth="20" />
        <path d="M80 130Q30 125 12 62l22-6q18 40 60 40z" fill="#ee2b1c" />
        <path d="M70 90h160q22 110-45 115h-70Q48 200 70 90z" fill="#ee2b1c" />
        <path d="M82 84q68-60 136 0z" fill="#ffc31f" /><circle cx="150" cy="44" r="13" fill="#ee2b1c" />
        <circle cx="125" cy="140" r="8" fill="#2b0a2e" /><circle cx="175" cy="140" r="8" fill="#2b0a2e" /><path d="M135 160q15 14 30 0" fill="none" stroke="#2b0a2e" strokeWidth="7" strokeLinecap="round" />
      </svg>
      <p className="fat">I&apos;m a teapot.</p>
    </div>
  );
}

/** Pitch black, with a torch that follows the pointer or finger. */
function Fuse() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      box.current?.style.setProperty("--x", `${e.clientX}px`);
      box.current?.style.setProperty("--y", `${e.clientY}px`);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", move);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
    };
  }, []);
  return <div className="fuse" ref={box} role="status"><p>You blew the fuse. Here is a torch. Someone is on the way.</p></div>;
}

function Disco() {
  const tiles = [];
  for (let y = 0; y < 9; y++)
    for (let x = 0; x < 9; x++)
      tiles.push(<rect key={`${x}-${y}`} x={x * 20 + 5} y={y * 20 + 65} width="19" height="19" fill={["#dfe6f5", "#aab6d3", "#ffffff", "#8593b8", "#ffc31f"][(x * 7 + y * 3 + ((x * y) % 3)) % 5]} />);
  return (
    <div className="boom" aria-hidden="true">
      {["#ff9fd0", "#ffc31f", "#86c8ff", "#86dfb0", "#c2a5ff"].map((c, i) => (
        <div key={c} className="spot" style={{ background: c, left: `${i * 18 - 14}%`, top: `${(i % 3) * 26 - 12}%`, animationDelay: `${-i * 1.1}s`, animationDuration: `${3.4 + i * 0.7}s` }} />
      ))}
      <svg className="ball" viewBox="0 0 190 260">
        <defs><clipPath id="ball"><circle cx="95" cy="155" r="90" /></clipPath></defs>
        <rect x="93" width="4" height="70" fill="#2b0a2e" />
        <circle cx="95" cy="155" r="90" fill="#5d6a91" />
        <g clipPath="url(#ball)">{tiles}</g>
      </svg>
    </div>
  );
}

function Vim({ onExit }: { onExit: () => void }) {
  const [line, setLine] = useState("");
  const [msg, setMsg] = useState('"your_life.txt" 1L, 0B');
  const [tries, setTries] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus(), []);
  const miss = () => {
    const n = tries + 1;
    setTries(n);
    setMsg(["Nope.", "Still here.", "E37: No write since last change", "You are part of the editor now.", "Psst: type :q! and press Enter."][Math.min(n - 1, 4)]);
  };
  return (
    <div
      ref={box} className="vim" role="dialog" aria-label="A pretend vim. Type :q! and press Enter to leave." tabIndex={-1}
      onClick={() => (tries >= 6 ? onExit() : miss())}
      onKeyDown={(e) => {
        if (e.key === "Tab" || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Enter") {
          if (/^:(q!?|wq!?|x|qa!?)$/.test(line)) return onExit();
          setLine("");
          miss();
        } else if (e.key === "Escape") {
          setLine("");
          miss();
        } else if (e.key === "Backspace") setLine((l) => l.slice(0, -1));
        else if (e.key.length === 1) {
          if (line.startsWith(":") || e.key === ":") setLine((l) => (l + e.key).slice(0, 60));
          else miss();
        }
      }}
    >
      <div>{"You only wanted to edit one file.\n" + "~\n".repeat(14)}</div>
      <div aria-live="polite">{line || msg}</div>
    </div>
  );
}
