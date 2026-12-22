import { columnAt, type Song } from "./audio";
import type { Palette } from "./palettes";
import { sleeveSvg } from "./sleeve";

/** Canvas artwork for images and video. `beat` is a position in steps, or null for a still. */
export type FormatId = "story" | "post" | "wide";
export const FORMATS: Record<FormatId, { w: number; h: number; label: string; use: string }> = {
  story: { w: 1080, h: 1920, label: "Story", use: "Stories, Reels, TikTok, Shorts, Status" },
  post: { w: 1080, h: 1350, label: "Post", use: "Instagram, LinkedIn and Threads feeds" },
  wide: { w: 1200, h: 630, label: "Wide", use: "X, Bluesky, Reddit, blog posts" },
};
export type Painter = (c: CanvasRenderingContext2D, beat: number | null) => void;

const HOST = "gitpulse-theta.vercel.app";

async function loadArt(name: string, pal: Palette): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = "data:image/svg+xml," + encodeURIComponent(sleeveSvg(name, pal));
  await img.decode();
  return img;
}

async function fonts() {
  const css = getComputedStyle(document.documentElement);
  const fat = css.getPropertyValue("--font-display") || "sans-serif";
  const body = css.getPropertyValue("--font-body") || "sans-serif";
  await Promise.all([document.fonts.load(`40px ${fat}`), document.fonts.load(`600 40px ${body}`)]).catch(() => {});
  return { fat, body };
}

/** Sets the largest font that fits and returns its size. */
function fit(c: CanvasRenderingContext2D, text: string, width: number, max: number, family: string): number {
  let size = max;
  c.font = `${size}px ${family}`;
  const w = c.measureText(text).width;
  if (w > width) size = Math.floor((size * width) / w);
  c.font = `${size}px ${family}`;
  return size;
}

function disc(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

function vinyl(c: CanvasRenderingContext2D, x: number, y: number, r: number, art: HTMLImageElement, pal: Palette, beat: number | null) {
  c.save();
  c.translate(x, y);
  disc(c, 0, 0, r, pal.ink);
  c.strokeStyle = pal.pale;
  c.lineWidth = Math.max(1.5, r / 170);
  c.globalAlpha = 0.13;
  for (let g = 0.46; g < 0.98; g += 0.055) {
    c.beginPath();
    c.arc(0, 0, r * g, 0, Math.PI * 2);
    c.stroke();
  }
  // Two still highlights, so the spin reads against them.
  c.fillStyle = pal.pale;
  c.globalAlpha = 0.09;
  for (const a of [-0.62, Math.PI - 0.62]) {
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, r, a - 0.16, a + 0.16);
    c.fill();
  }
  c.globalAlpha = 1;
  c.rotate((beat ?? 0) * 0.42);
  c.beginPath();
  c.arc(0, 0, r * 0.38, 0, Math.PI * 2);
  c.clip();
  c.drawImage(art, -r * 0.38, -r * 0.38, r * 0.76, r * 0.76);
  disc(c, 0, 0, r * 0.032, pal.bg);
  c.restore();
}

function dots(c: CanvasRenderingContext2D, song: Song, pal: Palette, x: number, y: number, w: number, rowH: number, beat: number | null) {
  const cols = song.grid[0].length;
  const u = w / cols;
  const at = beat === null ? -1 : columnAt(song.grid, Math.floor(beat));
  if (at >= 0) {
    c.fillStyle = pal.ink;
    c.globalAlpha = 0.18;
    c.beginPath();
    c.roundRect(x + at * u - u * 0.15, y - rowH * 0.25, u * 1.3, rowH * 7.5, u * 0.65);
    c.fill();
  }
  song.grid.forEach((row, r) =>
    row.forEach((l, k) => {
      c.globalAlpha = l ? 1 : 0.22;
      const punch = k === at && l ? 1.55 : 1;
      disc(c, x + u * (k + 0.5), y + rowH * (r + 0.5), u * [0.12, 0.27, 0.35, 0.43, 0.5][l] * punch, l ? [pal.c, pal.a, pal.ink][r % 3] : pal.ink);
    }));
  c.globalAlpha = 1;
}

export interface ProfileArt {
  /** Name the sleeve is generated from. */
  art: string;
  name: string;
  palette: Palette;
  song: Song;
  lines: string[];
}

export async function profilePainter(p: ProfileArt, format: FormatId): Promise<Painter> {
  const [art, { fat, body }] = await Promise.all([loadArt(p.art, p.palette), fonts()]);
  const { w: W, h: H } = FORMATS[format];
  const pal = p.palette;
  return (c, beat) => {
    c.textAlign = "left";
    c.fillStyle = pal.bg;
    c.fillRect(0, 0, W, H);
    const M = format === "wide" ? 60 : 72;
    if (format === "wide") {
      vinyl(c, M + 300, 200, 142, art, pal, beat);
      c.drawImage(art, M, 50, 300, 300);
      c.fillStyle = pal.ink;
      const size = fit(c, p.name, W - 550 - M, 104, fat);
      c.fillText(p.name, 550, 160 + size * 0.2);
      c.font = `600 34px ${body}`;
      p.lines.slice(0, 2).forEach((l, i) => c.fillText(l, 550, 250 + i * 46));
      dots(c, p.song, pal, M, 392, W - M * 2, 20, beat);
      footer(c, 592, W, M, 30);
      return;
    }
    // Stories hide roughly the top and bottom 250px behind the app's own buttons.
    const story = format === "story";
    const top = story ? 250 : 72;
    const S = story ? 640 : 560;
    vinyl(c, M + S, top + S / 2, S * 0.47, art, pal, beat);
    c.drawImage(art, M, top, S, S);
    c.fillStyle = pal.ink;
    const size = fit(c, p.name, W - M * 2, 150, fat);
    const base = top + S + 40 + size * 0.85;
    c.fillText(p.name, M, base);
    c.font = `600 ${story ? 46 : 40}px ${body}`;
    const gap = story ? 62 : 54;
    p.lines.slice(0, story ? 3 : 2).forEach((l, i) => c.fillText(l, M, base + 84 + i * gap));
    const rowH = story ? 38 : 27;
    const foot = H - (story ? 270 : 72);
    dots(c, p.song, pal, M, foot - 74 - rowH * 7, W - M * 2, rowH, beat);
    footer(c, foot, W, M, 40);
  };

  function footer(c: CanvasRenderingContext2D, y: number, width: number, m: number, size: number) {
    c.fillStyle = pal.ink;
    c.font = `${size}px ${fat}`;
    c.fillText("GitPulse", m, y);
    c.textAlign = "right";
    c.font = `600 ${size * 0.8}px ${body}`;
    c.fillText(HOST, width - m, y);
    c.textAlign = "left";
  }
}

export interface ClashArt {
  verdict: string;
  sides: [{ login: string; palette: Palette }, { login: string; palette: Palette }];
}

export async function clashPainter(p: ClashArt, format: FormatId): Promise<Painter> {
  const [a, b] = p.sides;
  const [artA, artB, { fat, body }] = await Promise.all([loadArt(a.login, a.palette), loadArt(b.login, b.palette), fonts()]);
  const { w: W, h: H } = FORMATS[format];
  const ink = a.palette.ink;
  const pale = a.palette.pale;
  const wide = format === "wide";
  return (c, beat) => {
    c.textAlign = "left";
    if (wide) {
      const h = 440;
      [[a, artA, 0] as const, [b, artB, 600] as const].forEach(([s, art, x]) => {
        c.fillStyle = s.palette.bg;
        c.fillRect(x, 0, 600, h);
        vinyl(c, x + 300, 262, 158, art, s.palette, beat);
        c.fillStyle = s.palette.ink;
        c.textAlign = "center";
        fit(c, s.login, 520, 64, fat);
        c.fillText(s.login, x + 300, 78);
      });
      c.fillStyle = ink;
      c.fillRect(0, h, W, H - h);
      c.fillStyle = pale;
      fit(c, p.verdict, W - 120, 76, fat);
      c.fillText(p.verdict, W / 2, 538);
      c.font = `600 26px ${body}`;
      c.fillText(HOST, W / 2, 596);
      c.textAlign = "left";
      return;
    }
    const band = 330;
    const half = (H - band) / 2;
    const story = format === "story";
    const r = story ? 270 : 205;
    [[a, artA, 0] as const, [b, artB, 1] as const].forEach(([s, art, i]) => {
      const y = i ? half + band : 0;
      c.fillStyle = s.palette.bg;
      c.fillRect(0, y, W, half);
      // Names sit next to the verdict band, clear of the app buttons at the edges of a story.
      vinyl(c, i ? 72 + r : W - 72 - r, i ? y + half - r - (story ? 70 : 40) : y + r + (story ? 70 : 40), r, art, s.palette, beat);
      c.fillStyle = s.palette.ink;
      c.textAlign = i ? "right" : "left";
      const size = fit(c, s.login, W - 144, 128, fat);
      c.fillText(s.login, i ? W - 72 : 72, i ? y + 36 + size * 0.85 : y + half - 46);
    });
    c.fillStyle = ink;
    c.fillRect(0, half, W, band);
    c.fillStyle = pale;
    c.textAlign = "center";
    const size = fit(c, p.verdict, W - 120, 110, fat);
    c.fillText(p.verdict, W / 2, half + 150 + size * 0.3);
    c.font = `600 34px ${body}`;
    c.fillText(HOST, W / 2, half + band - 50);
    c.textAlign = "left";
  };
}

export function still(paint: Painter, format: FormatId): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = FORMATS[format].w;
  canvas.height = FORMATS[format].h;
  paint(canvas.getContext("2d")!, null);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("The image could not be drawn."))), "image/png"));
}
