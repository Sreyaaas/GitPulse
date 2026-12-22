import { hash, rng } from "./hash";
import { paletteFor, type Palette } from "./palettes";

/**
 * Generative record sleeves. Returns the inside of a 400x400 SVG, built only
 * from numbers and palette colours, so it is safe to inline anywhere.
 */
type Draw = (r: () => number, c: string[]) => string;

const S = 400;
const n = (v: number) => Math.round(v * 10) / 10;
const rect = (x: number, y: number, w: number, h: number, f: string) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}"/>`;
const circle = (x: number, y: number, r: number, f: string) =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"/>`;

const arches: Draw = (r, c) => {
  const left = r() > 0.5;
  let out = "";
  for (let i = 0; i < 6; i++) out += circle(left ? 0 : S, S, 350 - i * 58, c[(i + 1) % c.length]);
  return out + circle(left ? 325 : 75, 75, 46, c[1]);
};

const sunburst: Draw = (r, c) => {
  const cx = 120 + r() * 160;
  const cy = 150 + r() * 120;
  const rays = 28 + Math.floor(r() * 4) * 4;
  let out = "";
  for (let i = 0; i < rays; i += 2) {
    const a0 = (i / rays) * Math.PI * 2;
    const a1 = ((i + 1) / rays) * Math.PI * 2;
    out += `<path d="M${n(cx)} ${n(cy)}L${n(cx + 700 * Math.cos(a0))} ${n(cy + 700 * Math.sin(a0))}L${n(cx + 700 * Math.cos(a1))} ${n(cy + 700 * Math.sin(a1))}Z" fill="${c[1]}"/>`;
  }
  return out + circle(cx, cy, 108, c[2]) + circle(cx, cy, 68, c[3]) + circle(cx, cy, 28, c[1]);
};

const quarters: Draw = (r, c) => {
  const s = S / 4;
  let out = "";
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) {
      const bg = Math.floor(r() * c.length);
      const fg = (bg + 1 + Math.floor(r() * (c.length - 1))) % c.length;
      const k = Math.floor(r() * 5);
      const X = x * s;
      const Y = y * s;
      out += rect(X, Y, s + 0.5, s + 0.5, c[bg]);
      if (k === 4) out += circle(X + s / 2, Y + s / 2, s * 0.32, c[fg]);
      else {
        const px = k % 2 ? X + s : X;
        const py = k > 1 ? Y + s : Y;
        const ex = k % 2 ? X : X + s;
        const ey = k > 1 ? Y : Y + s;
        out += `<path d="M${px} ${py}L${ex} ${py}A${s} ${s} 0 0 ${k === 0 || k === 3 ? 1 : 0} ${px} ${ey}Z" fill="${c[fg]}"/>`;
      }
    }
  return out;
};

const flower: Draw = (r, c) => {
  const petals = 6 + Math.floor(r() * 5);
  let out = "";
  [176, 112].forEach((len, ring) => {
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * 360 + ring * (180 / petals);
      out += `<ellipse cx="200" cy="${n(190 - len * 0.58)}" rx="${n((len * 1.9) / petals)}" ry="${n(len * 0.5)}" fill="${c[1 + ring]}" transform="rotate(${n(a)} 200 190)"/>`;
    }
  });
  return rect(190, 190, 20, 220, c[3]) + out + circle(200, 190, 44, c[3]) + circle(200, 190, 20, c[1]);
};

const waves: Draw = (r, c) => {
  let out = "";
  const amp = 22 + r() * 24;
  const phase = r() * 100;
  for (let i = 0; i < 7; i++) {
    const y = 100 + i * 48;
    let d = `M-200 ${y}`;
    for (let x = -200; x < 700; x += 100) d += `Q${x + 25} ${n(y - amp)} ${x + 50} ${y}T${x + 100} ${y}`;
    out += `<path d="${d}V460H-200Z" fill="${c[(i + 1) % c.length]}" transform="translate(${n(phase - i * 22)} 0)"/>`;
  }
  return circle(90 + r() * 220, 78, 50, c[2]) + out;
};

const eye: Draw = (r, c) => {
  const look = (r() - 0.5) * 70;
  let lashes = "";
  for (let i = 0; i < 9; i++) {
    const a = ((-160 + i * 17.5) * Math.PI) / 180;
    lashes += `<path d="M${n(200 + 130 * Math.cos(a))} ${n(210 + 100 * Math.sin(a))}L${n(200 + 215 * Math.cos(a))} ${n(210 + 190 * Math.sin(a))}" stroke="${c[1]}" stroke-width="17"/>`;
  }
  return (
    lashes +
    `<path d="M20 210Q200 40 380 210Q200 380 20 210Z" fill="${c[2]}"/>` +
    circle(200 + look, 210, 78, c[3]) +
    circle(200 + look, 210, 40, c[1]) +
    circle(222 + look, 188, 13, c[2])
  );
};

const bars: Draw = (r, c) => {
  let out = "";
  for (let i = 0; i < 8; i++) {
    const top = S - (70 + r() * 270);
    const col = c[1 + (i % (c.length - 1))];
    out += `<path d="M${i * 50} 400V${n(top)}A25 25 0 0 1 ${i * 50 + 50} ${n(top)}V400Z" fill="${col}"/>`;
  }
  return out;
};

const stairs: Draw = (r, c) => {
  const up = r() > 0.5;
  let out = "";
  for (let i = 0; i < 7; i++) {
    const h = 58 * (i + 1);
    out += rect(up ? i * 58 : S - (i + 1) * 58, S - h, 58.5, h, c[1 + (i % 3)]);
  }
  return circle(up ? 105 : 295, 105, 62, c[2]) + out;
};

const DRAWS: Draw[] = [arches, sunburst, quarters, flower, waves, eye, bars, stairs];

export function sleeveArt(name: string, palette: Palette = paletteFor(name)): string {
  const h = hash("sleeve:" + name.toLowerCase());
  const r = rng(h);
  const pool = [palette.a, palette.b, palette.c, palette.pale, palette.ink];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return rect(0, 0, S, S, pool[0]) + DRAWS[(h >>> 7) % DRAWS.length](r, pool.slice(0, 4));
}

export function sleeveSvg(name: string, palette?: Palette): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">${sleeveArt(name, palette)}</svg>`;
}
