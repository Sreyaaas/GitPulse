import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { fmtNum, plural, toGrid } from "./analyze";
import { yearOf } from "./embed";
import type { Day } from "./github";
import { PALETTES, paletteFor, type Palette } from "./palettes";
import { sleeveArt } from "./sleeve";

/** Link previews. They use only the public calendar, so crawlers never spend API quota. */
export const COVER = { width: 1200, height: 630 };

const uri = (inner: string) =>
  `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1200 630" width="1200" height="630">${inner}</svg>`).toString("base64")}`;

function record(name: string, p: Palette, x: number, y: number, r: number, fill = p.ink): string {
  const id = `l${Math.round(x)}`;
  const rings = [0.5, 0.6, 0.7, 0.8, 0.9].map((g) => `<circle cx="${x}" cy="${y}" r="${r * g}" fill="none" stroke="${p.pale}" stroke-opacity=".14" stroke-width="2"/>`).join("");
  const k = r * 0.38;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>${rings}<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${k}"/></clipPath><g clip-path="url(#${id})"><g transform="translate(${x - k} ${y - k}) scale(${(k * 2) / 400})">${sleeveArt(name, p)}</g></g><circle cx="${x}" cy="${y}" r="${r * 0.035}" fill="${p.bg}"/>`;
}

function dots(days: Day[], p: Palette): string {
  const grid = toGrid(days);
  const u = 1080 / Math.max(53, grid[0].length);
  return grid
    .map((row, r) => row.map((l, c) => `<circle cx="${(60 + u * (c + 0.5)).toFixed(1)}" cy="${402 + r * 20}" r="${(u * [0.12, 0.27, 0.35, 0.43, 0.5][l]).toFixed(1)}" fill="${l ? [p.c, p.a, p.ink][r % 3] : p.ink}"${l ? "" : ' fill-opacity=".22"'}/>`).join(""))
    .join("");
}

async function render(art: string, children: React.ReactNode): Promise<ImageResponse> {
  const font = await readFile(join(process.cwd(), "assets/BagelFatOne.woff"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Bagel" }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img width={1200} height={630} src={uri(art)} style={{ position: "absolute", left: 0, top: 0 }} />
        {children}
      </div>
    ),
    { ...COVER, fonts: [{ name: "Bagel", data: font, weight: 400 }], headers: { "Cache-Control": "public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400" } },
  );
}

export async function profileCover(name: string) {
  const p = paletteFor(name);
  const { days, total, active } = await yearOf(name);
  const art = `<rect width="1200" height="630" fill="${p.bg}"/>${record(name, p, 360, 200, 142)}<clipPath id="s"><rect x="60" y="50" width="300" height="300"/></clipPath><g clip-path="url(#s)"><g transform="translate(60 50) scale(.75)">${sleeveArt(name, p)}</g></g>${days.length ? dots(days, p) : ""}`;
  return render(art, (
    <>
      <div style={{ position: "absolute", left: 550, top: 60, width: 600, height: 280, display: "flex", flexDirection: "column", justifyContent: "center", color: p.ink }}>
        <div style={{ fontSize: Math.min(104, 1000 / name.length), lineHeight: 1.1 }}>{name}</div>
        <div style={{ fontSize: 36, marginTop: 14, lineHeight: 1.2 }}>{total ? `${fmtNum(total)} contributions on ${plural(active, "day")}. Press play.` : "A year on GitHub, as a record. Press play."}</div>
      </div>
      <div style={{ position: "absolute", left: 60, top: 560, fontSize: 34, color: p.ink, display: "flex" }}>GitPulse</div>
    </>
  ));
}

export async function clashCover(a: string, b: string) {
  const pa = paletteFor(a);
  const other = paletteFor(b);
  const pb = other.id === pa.id ? PALETTES[(PALETTES.indexOf(pa) + 1) % PALETTES.length] : other;
  const [ya, yb] = await Promise.all([yearOf(a), yearOf(b)]);
  const art = `<rect width="600" height="450" fill="${pa.bg}"/><rect x="600" width="600" height="450" fill="${pb.bg}"/><rect y="450" width="1200" height="180" fill="${pa.ink}"/>${record(a, pa, 300, 270, 158)}${record(b, pb, 900, 270, 158)}`;
  const side = (name: string, p: Palette, left: number) => (
    <div style={{ position: "absolute", left, top: 22, width: 600, height: 80, display: "flex", alignItems: "center", justifyContent: "center", color: p.ink, fontSize: Math.min(62, 860 / name.length) }}>{name}</div>
  );
  return render(art, (
    <>
      {side(a, pa, 0)}
      {side(b, pb, 600)}
      <div style={{ position: "absolute", left: 0, top: 450, width: 1200, height: 180, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: pa.pale }}>
        <div style={{ fontSize: 58, display: "flex" }}>{ya.total && yb.total ? `${fmtNum(ya.total)} against ${fmtNum(yb.total)}` : "Who takes it?"}</div>
        <div style={{ fontSize: 28, display: "flex" }}>{ya.total && yb.total ? "contributions this year. Hear them clash on GitPulse." : "Hear them clash on GitPulse."}</div>
      </div>
    </>
  ));
}

export async function homeCover() {
  const p = PALETTES[0];
  const art = `<rect width="1200" height="630" fill="${p.bg}"/>${record("shadcn", PALETTES[2], 930, 315, 330, p.a)}`;
  return render(art, <div style={{ position: "absolute", left: 60, top: 0, width: 900, height: 630, display: "flex", alignItems: "center", fontSize: 140, lineHeight: 0.95, color: p.ink }}>Your GitHub has a beat.</div>);
}
