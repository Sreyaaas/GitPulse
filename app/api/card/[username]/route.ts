import { NextRequest } from "next/server";
import { getGitHubData } from "@/lib/github/api";
import { calculateLanguages } from "@/lib/github/language";
import { generateInsights } from "@/lib/github/parser";
import { escapeXml, formatCompactNumber, truncate } from "@/lib/github/utils";

export const runtime = "nodejs";

function renderErrorCard(message: string, dark: boolean): string {
  const bg = dark ? "#0E0E10" : "#F6F5F1";
  const border = dark ? "#27272A" : "#DCD9D0";
  const ink = dark ? "#F2F1ED" : "#141413";
  const muted = dark ? "#9A9891" : "#57534E";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="120" viewBox="0 0 640 120">
  <rect x="0.5" y="0.5" width="639" height="119" rx="10" fill="${bg}" stroke="${border}"/>
  <text x="28" y="54" fill="${ink}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="16" font-weight="600">GitPulse Dossier</text>
  <text x="28" y="80" fill="${muted}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12">${escapeXml(message)}</text>
</svg>`;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const dark = request.nextUrl.searchParams.get("theme") === "dark";

  const result = await getGitHubData(username);
  if (!result.ok) {
    return new Response(renderErrorCard(result.message, dark), {
      status: result.reason === "not_found" ? 404 : 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  }

  const { user, repos, events } = result.data;
  const insights = generateInsights(user, repos, events);
  const languages = calculateLanguages(repos).slice(0, 5);

  const bg = dark ? "#0E0E10" : "#F6F5F1";
  const surface = dark ? "#161619" : "#FFFFFF";
  const border = dark ? "#27272A" : "#DCD9D0";
  const ink = dark ? "#F2F1ED" : "#141413";
  const muted = dark ? "#9A9891" : "#57534E";
  const subtle = dark ? "#6E6C66" : "#78716C";
  const accent = dark ? "#E05D42" : "#C84B31";
  const track = dark ? "#27272A" : "#E6E3DC";

  const displayName = escapeXml(truncate(user.name || user.login, 28));
  const handle = escapeXml(`@${user.login}`);
  const archetype = escapeXml(truncate(insights.archetype, 34));
  const lastActive =
    insights.lastActiveDaysAgo === null
      ? "Dormant"
      : insights.lastActiveDaysAgo === 0
      ? "Active today"
      : `${insights.lastActiveDaysAgo}d ago`;

  // Language stacked bar (width 244)
  const barW = 244;
  const totalPct = languages.reduce((s, l) => s + l.percentage, 0) || 1;
  let cursorX = 0;
  const langSegments = languages
    .map((lang) => {
      const w = Math.max(4, (lang.percentage / totalPct) * barW);
      const seg = `<rect x="${28 + cursorX}" y="170" width="${Math.min(w, barW - cursorX)}" height="6" fill="${lang.color}"/>`;
      cursorX += w;
      return seg;
    })
    .join("");

  const langLegend = languages
    .slice(0, 3)
    .map((lang, idx) => {
      const x = 28 + idx * 88;
      return `<circle cx="${x + 3.5}" cy="193" r="3" fill="${lang.color}"/>
      <text x="${x + 11}" y="196.5" fill="${muted}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10">${escapeXml(truncate(lang.name, 9))} ${lang.percentage}%</text>`;
    })
    .join("");

  // 5-axis horizontal mini bars on the right side
  const axesSvg = insights.scoreAxes
    .map((axis, idx) => {
      const y = 78 + idx * 24;
      const ratio = axis.max > 0 ? axis.score / axis.max : 0;
      const fillW = Math.round(ratio * 116);
      const barColor = idx === 0 ? accent : ink;
      return `
      <text x="372" y="${y}" fill="${muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="10.5">${escapeXml(axis.label)}</text>
      <rect x="494" y="${y - 7.5}" width="84" height="5" rx="1" fill="${track}"/>
      <rect x="494" y="${y - 7.5}" width="${Math.max(2, Math.round((fillW / 116) * 84))}" height="5" rx="1" fill="${barColor}"/>
      <text x="612" y="${y}" text-anchor="end" fill="${ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" font-weight="600">${axis.score}/${axis.max}</text>`;
    })
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="224" viewBox="0 0 640 224" role="img" aria-label="GitPulse dossier for ${handle}">
  <title>GitPulse — ${displayName} (${handle})</title>
  <rect x="0.5" y="0.5" width="639" height="223" rx="10" fill="${bg}" stroke="${border}"/>
  <rect x="348" y="24" width="1" height="176" fill="${border}"/>

  <!-- Left header -->
  <rect x="28" y="26" width="8" height="8" rx="1" fill="${accent}"/>
  <text x="43" y="34" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" font-weight="600" letter-spacing="0.08em">GITPULSE DOSSIER · ${insights.joinedYear}–PRESENT</text>

  <text x="28" y="69" fill="${ink}" font-family="Georgia, 'Times New Roman', serif" font-size="28" font-weight="400" letter-spacing="-0.02em">${displayName}</text>
  <text x="28" y="90" fill="${muted}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5">${handle}  ·  ${archetype}</text>

  <!-- Key metric boxes -->
  <rect x="28" y="108" width="96" height="44" rx="5" fill="${surface}" stroke="${border}"/>
  <text x="38" y="125" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9" letter-spacing="0.05em">STARS</text>
  <text x="38" y="143" fill="${ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15" font-weight="600">${escapeXml(formatCompactNumber(insights.authenticStars))}</text>

  <rect x="132" y="108" width="96" height="44" rx="5" fill="${surface}" stroke="${border}"/>
  <text x="142" y="125" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9" letter-spacing="0.05em">ORIGINALS</text>
  <text x="142" y="143" fill="${ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15" font-weight="600">${insights.authoredReposCount}</text>

  <rect x="236" y="108" width="96" height="44" rx="5" fill="${surface}" stroke="${border}"/>
  <text x="246" y="125" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9" letter-spacing="0.05em">FOLLOWERS</text>
  <text x="246" y="143" fill="${ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15" font-weight="600">${escapeXml(formatCompactNumber(user.followers))}</text>

  <!-- Languages -->
  <clipPath id="lang-bar-clip">
    <rect x="28" y="170" width="${barW}" height="6" rx="2"/>
  </clipPath>
  <rect x="28" y="170" width="${barW}" height="6" rx="2" fill="${track}"/>
  <g clip-path="url(#lang-bar-clip)">${langSegments}</g>
  ${langLegend}

  <!-- Right Score Panel -->
  <text x="372" y="34" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" font-weight="600" letter-spacing="0.08em">INDEX SCORE</text>
  <text x="612" y="34" text-anchor="end" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10">${escapeXml(lastActive)}</text>

  <text x="372" y="59" fill="${ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="22" font-weight="700">${insights.healthScore}<tspan fill="${subtle}" font-size="12" font-weight="500"> / 100</tspan></text>
  <rect x="572" y="39" width="40" height="22" rx="4" fill="${accent}"/>
  <text x="592" y="54.5" text-anchor="middle" fill="#FFFFFF" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" font-weight="700">${escapeXml(insights.grade)}</text>

  ${axesSvg}

  <text x="372" y="198" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9.5">Cadence: ${escapeXml(insights.rhythm)} · Hygiene: ${insights.hygiene.licenseCoverage}% licensed</text>
</svg>`;

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
