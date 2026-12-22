import { fmtNum, plural, toGrid } from "./analyze";
import { isValidName, loadCalendar } from "./github";
import { PALETTES, paletteFor } from "./palettes";
import { sleeveArt } from "./sleeve";

/**
 * SVG embeds for READMEs. They only need the public calendar, so they never
 * spend API quota. `isValidName` guards every string that reaches the markup.
 */
const HEADERS = {
  "Content-Type": "image/svg+xml; charset=utf-8",
  "Cache-Control": "public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
};
export const svg = (body: string, status = 200) => new Response(body, { status, headers: HEADERS });
const FAT = `font-family="'Arial Black','Segoe UI Black',Impact,sans-serif" font-weight="900"`;
const BODY = `font-family="'Segoe UI',Helvetica,Arial,sans-serif" font-weight="600"`;

export async function yearOf(name: string) {
  const days = await loadCalendar(name);
  return { days, total: days.reduce((s, d) => s + d.count, 0), active: days.filter((d) => d.count).length };
}

export async function card(name: string, ink: string | null): Promise<Response> {
  if (!isValidName(name)) return svg(`<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>`, 400);
  const p = PALETTES.find((x) => x.id === ink) ?? paletteFor(name);
  const { days, total, active } = await yearOf(name);
  const grid = toGrid(days);
  const cols = grid[0].length;
  const X = 392;
  const u = 416 / Math.max(cols, 53);
  let dots = "";
  grid.forEach((row, r) =>
    row.forEach((l, c) => {
      const color = l ? [p.b, p.a, p.bg][r % 3] : p.pale;
      dots += `<circle cx="${(X + u * (c + 0.5)).toFixed(1)}" cy="${(142 + r * 13).toFixed(1)}" r="${[0.9, 1.9, 2.6, 3.2, 3.9][l]}" fill="${color}"${l ? "" : ' opacity=".35"'}/>`;
    }));
  const size = Math.min(44, 620 / name.length);
  const dur = Math.max(8, cols * 0.26).toFixed(1);
  return svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 280" width="840" height="280" role="img" aria-label="${name} on GitPulse: ${plural(total, "contribution")} in the last year">
<rect width="840" height="280" fill="${p.ink}"/>
<g transform="translate(262 140)"><g><circle r="108" fill="#000" fill-opacity=".55"/>${[100, 90, 80, 70, 60].map((r) => `<circle r="${r}" fill="none" stroke="${p.pale}" stroke-opacity=".13"/>`).join("")}<path d="M0-100A100 100 0 0 1 100 0H60A60 60 0 0 0 0-60Z" fill="${p.pale}" fill-opacity=".1"/><circle r="38" fill="${p.a}"/><circle cx="20" r="6" fill="${p.b}"/><circle r="5" fill="${p.ink}"/><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="3.6s" repeatCount="indefinite"/></g></g>
<svg x="0" y="0" width="280" height="280" viewBox="0 0 400 400">${sleeveArt(name, p)}</svg>
<text x="${X}" y="72" fill="${p.pale}" font-size="${size.toFixed(1)}" ${FAT}>${name}</text>
<text x="${X}" y="104" fill="${p.pale}" font-size="17" ${BODY}>${days.length ? `${fmtNum(total)} contributions on ${plural(active, "day")}` : "Press play to hear this one"}</text>
${days.length ? `<rect x="${X}" y="131" width="${u.toFixed(2)}" height="100" rx="4" fill="${p.pale}" fill-opacity=".3"><animate attributeName="x" from="${X}" to="${(X + u * (cols - 1)).toFixed(1)}" dur="${dur}s" repeatCount="indefinite"/></rect>${dots}` : ""}
<text x="808" y="258" text-anchor="end" fill="${p.b}" font-size="14" ${FAT}>GitPulse</text>
</svg>`);
}

export async function badge(name: string): Promise<Response> {
  if (!isValidName(name)) return svg(`<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>`, 400);
  const p = paletteFor(name);
  const { days, total } = await yearOf(name);
  const text = days.length ? `${fmtNum(total)} this year` : "on GitPulse";
  const w = 40 + Math.ceil(text.length * 7.4);
  return svg(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="28" role="img" aria-label="GitPulse: ${text}">
<rect width="${w}" height="28" rx="14" fill="${p.ink}"/><circle cx="14" cy="14" r="10" fill="${p.a}"/><circle cx="14" cy="14" r="3" fill="${p.ink}"/><circle cx="20" cy="14" r="1.6" fill="${p.b}"><animateTransform attributeName="transform" type="rotate" from="0 14 14" to="360 14 14" dur="2s" repeatCount="indefinite"/></circle>
<text x="31" y="18.500" fill="${p.pale}" font-size="13" ${BODY}>${text}</text></svg>`);
}
