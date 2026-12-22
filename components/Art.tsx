"use client";
import { useEffect, useMemo, useRef } from "react";
import { airhorn, scratch } from "@/lib/audio";
import type { Palette } from "@/lib/palettes";
import { sleeveArt } from "@/lib/sleeve";
import { useEggs } from "./Eggs";

export function Sleeve({ name, palette, className }: { name: string; palette?: Palette; className?: string }) {
  // Markup is generated from numbers and palette colours only, never from the name itself.
  const html = useMemo(() => sleeveArt(name, palette), [name, palette]);
  return <svg className={className} viewBox="0 0 400 400" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function RecordMark() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="20" fill="var(--text, #2b0a2e)" />
      <circle cx="20" cy="20" r="9" fill="var(--a, #ee2b1c)" />
      <path d="M20 5a15 15 0 0 1 15 15h-5a10 10 0 0 0-10-10z" fill="var(--page, #ffc31f)" />
      <circle cx="20" cy="20" r="2.6" fill="var(--page, #ffc31f)" />
    </svg>
  );
}

export const PlayIcon = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {on ? <path d="M4 3h6v18H4zM14 3h6v18h-6z" /> : <path d="M5 2.5v19a1 1 0 0 0 1.5.9l15.5-9.500a1 1 0 0 0 0-1.800L6.500 1.600A1 1 0 0 0 5 2.500z" />}
  </svg>
);

/** A record you can grab. Dragging spins and scratches it; quick back-and-forth earns the horn. */
export function Vinyl({ name, palette, speed = 0 }: { name: string; palette?: Palette; speed?: number }) {
  const disc = useRef<HTMLDivElement>(null);
  const s = useRef({ angle: 0, vel: 0, held: false, last: 0, at: 0, dir: 0, turned: 0, flips: [] as number[] });
  const target = useRef(speed);
  const { find, dizzy } = useEggs();

  useEffect(() => {
    target.current = speed;
  }, [speed]);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let prev = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(50, t - prev);
      prev = t;
      const v = s.current;
      if (!v.held) {
        const goal = still ? 0 : target.current * 0.2;
        v.vel += (goal - v.vel) * Math.min(1, dt / 260);
        v.angle += v.vel * dt;
      }
      if (disc.current) disc.current.style.transform = `rotate(${v.angle}deg)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const angleAt = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI;
  };

  return (
    <div
      className="vinyl" role="img" aria-label={`${name} on vinyl. Drag to scratch.`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        Object.assign(s.current, { held: true, last: angleAt(e), at: e.timeStamp, vel: 0, turned: 0 });
      }}
      onPointerMove={(e) => {
        const v = s.current;
        if (!v.held) return;
        const a = angleAt(e);
        const d = ((a - v.last + 540) % 360) - 180;
        const dt = Math.max(1, e.timeStamp - v.at);
        v.angle += d;
        v.last = a;
        v.turned += d;
        if (Math.abs(v.turned) > 360 * 6) {
          v.turned = 0;
          dizzy();
        }
        if (dt < 28 || Math.abs(d) < 0.4) return;
        v.at = e.timeStamp;
        v.vel = Math.max(-1.6, Math.min(1.6, d / dt));
        scratch(d / 14);
        const dir = Math.sign(d);
        if (dir !== v.dir) {
          v.dir = dir;
          v.flips = [...v.flips.filter((t) => e.timeStamp - t < 4000), e.timeStamp];
          if (v.flips.length >= 8) {
            v.flips = [];
            airhorn();
            find("horn");
          }
        }
      }}
      onPointerUp={() => (s.current.held = false)}
      onPointerCancel={() => (s.current.held = false)}
    >
      <div ref={disc} style={{ position: "absolute", inset: 0 }}>
        <div className="disc" />
        <div className="label"><Sleeve name={name} palette={palette} /></div>
        <div className="hole" />
      </div>
      <div className="shine" />
    </div>
  );
}
