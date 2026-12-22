"use client";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WEEKDAYS, fmtDay, plural } from "@/lib/analyze";
import { Deck, KITS, ROW_SOUNDS, type KitName, type Song } from "@/lib/audio";
import type { Day } from "@/lib/github";
import { PlayIcon } from "./Art";
import { useEggs } from "./Eggs";

/** One deck, its play state, and the space bar. Shared by the cover's play button and the sequencer. */
export function useDeck(initial: Song) {
  const [deck] = useState(() => new Deck(initial));
  const [song, setSongState] = useState(initial);
  const [playing, setPlaying] = useState(false);
  const { find } = useEggs();

  useEffect(() => {
    deck.onEnd(() => setPlaying(false));
    return () => deck.destroy();
  }, [deck]);

  const setSong = useCallback((next: Song) => {
    deck.load(next);
    setSongState(next);
  }, [deck]);

  const toggle = useCallback(() => {
    if (deck.playing) deck.stop();
    else {
      deck.play();
      setPlaying(true);
    }
  }, [deck]);

  /** Press to toggle, hold to cut the motor. */
  const hold = useRef<{ timer?: ReturnType<typeof setTimeout>; done: boolean; down: boolean }>({ done: false, down: false });
  const press = useCallback(() => {
    if (hold.current.down) return;
    hold.current.down = true;
    hold.current.done = false;
    hold.current.timer = setTimeout(() => {
      if (!deck.playing) return;
      hold.current.done = true;
      deck.brake();
      find("tape");
    }, 650);
  }, [deck, find]);
  const release = useCallback((act: boolean) => {
    if (!hold.current.down) return;
    hold.current.down = false;
    clearTimeout(hold.current.timer);
    if (act && !hold.current.done) toggle();
  }, [toggle]);

  useEffect(() => {
    const mine = (e: KeyboardEvent) => {
      if ((e.code !== "Space" && e.key !== " ") || e.ctrlKey || e.metaKey || e.altKey) return false;
      const el = e.target as HTMLElement;
      return !!el.closest("[data-play]") || !el.closest("input,textarea,select,button,a,[role=dialog]");
    };
    const down = (e: KeyboardEvent) => {
      if (!mine(e)) return;
      e.preventDefault();
      if (!e.repeat) press();
    };
    const up = (e: KeyboardEvent) => {
      if (!mine(e)) return;
      e.preventDefault();
      release(true);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [press, release]);

  return { deck, song, setSong, playing, toggle, press, release };
}
export type DeckHook = ReturnType<typeof useDeck>;

export function PlayButton({ d, label, round = false }: { d: DeckHook; label: string; round?: boolean }) {
  return (
    <button
      className={round ? "play fab" : "play fat"} data-play aria-pressed={d.playing} aria-label={round ? (d.playing ? "Stop" : label) : undefined}
      onPointerDown={(e) => e.button === 0 && d.press()}
      onPointerUp={() => d.release(true)}
      onPointerLeave={() => d.release(false)}
      onPointerCancel={() => d.release(false)}
      onContextMenu={(e) => e.preventDefault()}
      // Pointer and space are handled above; this covers Enter and assistive tech.
      onClick={(e) => e.detail === 0 && d.toggle()}
    >
      <PlayIcon on={d.playing} />
      {!round && (d.playing ? "Stop" : label)}
    </button>
  );
}

const Step = memo(function Step({ col, levels, dates, month, cursorRow }: { col: number; levels: string; dates: (Day | undefined)[]; month: string; cursorRow: number }) {
  return (
    <div className="step" data-col={col}>
      <b aria-hidden="true">{month}</b>
      {dates.map((d, row) => (
        <button
          key={row} className="pad" data-r={row} data-c={col} data-l={levels[row]} tabIndex={cursorRow === row ? 0 : -1}
          aria-label={d ? `${plural(d.count, "contribution")}, ${WEEKDAYS[row]} ${fmtDay(d.date)}` : `${WEEKDAYS[row]}, outside this year`}
        >
          <i />
        </button>
      ))}
    </div>
  );
});

export function Sequencer({ d, original, days, name }: { d: DeckHook; original: Song; days: Day[]; name: string }) {
  const { deck, song, setSong, playing } = d;
  const [muted, setMuted] = useState<number[]>([]);
  const [cursor, setCursor] = useState({ row: 1, col: 0 });
  const [saving, setSaving] = useState(false);
  const steps = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLParagraphElement>(null);
  const paint = useRef<number | null>(null);
  const idle = "Tap any dot to add or drop a beat.";

  const cols = song.grid[0].length;
  const byCell = useMemo(() => {
    const lead = days.length ? new Date(days[0].date + "T00:00:00Z").getUTCDay() : 0;
    return Array.from({ length: cols }, (_, c) => Array.from({ length: 7 }, (_, r) => days[c * 7 + r - lead] as Day | undefined));
  }, [days, cols]);
  const months = useMemo(() => {
    let prev = "";
    return byCell.map((week, i) => {
      const m = fmtDay((week.find(Boolean) ?? days[0]).date).split(" ")[1];
      const label = m !== prev && i < byCell.length - 1 ? m : "";
      prev = m;
      return label;
    });
  }, [byCell, days]);

  useEffect(() => {
    let on: Element | null = null;
    deck.onStep((c) => {
      on?.classList.remove("on");
      on = steps.current?.children[c] ?? null;
      on?.classList.add("on");
      const box = scroller.current;
      if (box && box.scrollWidth > box.clientWidth && on) box.scrollLeft = (on as HTMLElement).offsetLeft - box.clientWidth / 2;
      const week = byCell[c]?.filter(Boolean) as Day[] | undefined;
      if (readout.current && week?.length) {
        const sum = week.reduce((s, x) => s + x.count, 0);
        readout.current.textContent = `Week of ${fmtDay(week[0].date)}: ${sum ? plural(sum, "contribution") : "rest"}`;
      }
    });
    return () => on?.classList.remove("on");
  }, [deck, byCell]);

  const setCell = (row: number, col: number, level: number) => {
    const grid = deck.song.grid.map((r, i) => (i === row ? r.map((v, c) => (c === col ? level : v)) : r));
    setSong({ ...deck.song, grid });
    if (level && !deck.playing) deck.tap(row, col, level);
  };
  const cell = (t: EventTarget) => {
    const el = (t as HTMLElement).closest<HTMLElement>(".pad");
    return el ? { row: Number(el.dataset.r), col: Number(el.dataset.c) } : null;
  };
  const say = (t: EventTarget) => {
    const el = (t as HTMLElement).closest<HTMLElement>(".pad");
    if (el && readout.current && !deck.playing) readout.current.textContent = el.getAttribute("aria-label");
  };
  useEffect(() => {
    const up = () => (paint.current = null);
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, []);

  const toggleMute = (row: number) => {
    const next = muted.includes(row) ? muted.filter((r) => r !== row) : [...muted, row];
    deck.mute(next);
    setMuted(next);
  };

  const save = async () => {
    setSaving(true);
    try {
      const { renderWav } = await import("@/lib/audio");
      download(await renderWav(song, deck.muted), `${name}-year.wav`);
    } finally {
      setSaving(false);
    }
  };
  const remixed = song.grid !== original.grid || song.kit !== original.kit || song.bpm !== original.bpm;

  return (
    <>
      <div className={["rig", ...muted.map((m) => `m${m}`)].join(" ")}>
        <div className="rows">
          <span />
          {WEEKDAYS.map((w, r) => (
            <button key={w} aria-pressed={muted.includes(r)} onClick={() => toggleMute(r)} title={muted.includes(r) ? `Bring back ${w}s` : `Mute ${w}s`} aria-label={`Mute ${w}s, the ${ROW_SOUNDS[r].toLowerCase()}`}>
              {w.slice(0, 3)} <small>{ROW_SOUNDS[r]}</small>
            </button>
          ))}
        </div>
        <div className="scroll" ref={scroller}>
          <div
            className="steps" ref={steps} role="group" aria-label="Contribution steps. Use arrow keys to move, Enter to toggle."
            onPointerDown={(e) => {
              const c = cell(e.target);
              if (!c || e.pointerType !== "mouse" || e.button !== 0) return;
              paint.current = deck.song.grid[c.row][c.col] ? 0 : 4;
              setCell(c.row, c.col, paint.current);
            }}
            onPointerOver={(e) => {
              say(e.target);
              const c = cell(e.target);
              if (c && paint.current !== null && deck.song.grid[c.row][c.col] !== paint.current) setCell(c.row, c.col, paint.current);
            }}
            onPointerLeave={() => {
              if (readout.current && !deck.playing) readout.current.textContent = idle;
            }}
            onClick={(e) => {
              const c = cell(e.target);
              const mouse = (e.nativeEvent as PointerEvent).pointerType === "mouse";
              if (c && (e.detail === 0 || !mouse)) setCell(c.row, c.col, deck.song.grid[c.row][c.col] ? 0 : 4);
            }}
            onFocus={(e) => say(e.target)}
            onKeyDown={(e) => {
              const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
              const c = cell(e.target);
              if (!step || !c) return;
              e.preventDefault();
              const next = { row: (c.row + step[0] + 7) % 7, col: (c.col + step[1] + cols) % cols };
              setCursor(next);
              steps.current?.querySelector<HTMLElement>(`[data-r="${next.row}"][data-c="${next.col}"]`)?.focus();
            }}
          >
            {byCell.map((dates, c) => (
              <Step key={c} col={c} dates={dates} month={months[c]} levels={song.grid.map((r) => r[c]).join("")} cursorRow={cursor.col === c ? cursor.row : -1} />
            ))}
          </div>
        </div>
      </div>
      <p className="readout" ref={readout}>{idle}</p>
      <div className="desk">
        <PlayButton d={d} label="Play" />
        <label>
          Tempo
          <input type="range" min={70} max={190} value={song.bpm} onChange={(e) => setSong({ ...song, bpm: Number(e.target.value) })} />
          <output>{song.bpm} BPM</output>
        </label>
        <div className="picks" role="group" aria-label="Sound kit">
          {KITS.map((k) => (
            <button key={k.id} className="pick" aria-pressed={song.kit === k.id} onClick={() => setSong({ ...song, kit: k.id as KitName })}>{k.name}</button>
          ))}
        </div>
        {remixed && <button className="link" onClick={() => setSong(original)}>Undo remix</button>}
        <button className="btn pop" disabled={saving} onClick={save}>{saving ? "Recording…" : playing || !remixed ? "Save as WAV" : "Save remix as WAV"}</button>
      </div>
    </>
  );
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
