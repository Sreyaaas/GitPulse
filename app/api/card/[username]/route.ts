import { NextRequest } from "next/server";
import { getGitHubData } from "@/lib/github/api";
import { calculateLanguages } from "@/lib/github/language";
import { generateInsights } from "@/lib/github/parser";
import { escapeXml, formatCompactNumber, truncate } from "@/lib/github/utils";

export const runtime = "nodejs";

function renderErrorCard(message: string, dark: boolean): string {
  const bg = dark ? "#0D1117" : "#FFFFFF";
  const border = dark ? "#2B333D" : "#E1E4E8";
  const ink = dark ? "#E6EDF3" : "#16181D";
  const muted = dark ? "#9AA4B2" : "#4D5562";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="108" viewBox="0 0 640 108">
  <rect x="0.5" y="0.5" width="639" height="107" rx="6" fill="${bg}" stroke="${border}"/>
  <text x="24" y="46" fill="${ink}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="14" font-weight="600">GitPulse</text>
  <text x="24" y="70" fill="${muted}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5">${escapeXml(truncate(message, 74))}</text>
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
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    });
  }

  const { user, repos, events } = result.data;
  const insights = generateInsights(user, repos, events);
  const languages = calculateLanguages(repos).slice(0, 5);

  const bg = dark ? "#0D1117" : "#FFFFFF";
  const panel = dark ? "#161B22" : "#F6F7F9";
  const border = dark ? "#2B333D" : "#E1E4E8";
  const ink = dark ? "#E6EDF3" : "#16181D";
  const muted = dark ? "#9AA4B2" : "#4D5562";
  const subtle = dark ? "#7D8794" : "#697381";
  const accent = dark ? "#58A6FF" : "#0B57D0";
  const track = dark ? "#262E38" : "#E6E9EE";

  const displayName = escapeXml(truncate(user.name || user.login, 28));
  const handle = escapeXml(`@${user.login}`);
  const archetype = escapeXml(truncate(insights.archetype, 34));
  const lastActive =
    insights.lastActiveDaysAgo === null
      ? "Dormant"
      : insights.lastActiveDaysAgo === 0
      ? "Active today"
      : `Pushed ${insights.lastActiveDaysAgo}d ago`;

  const barW = 280;
  const totalPct = languages.reduce((s, l) => s + l.percentage, 0) || 1;
  let cursorX = 0;
  const langSegments = languages
    .map((lang) => {
      const w = Math.max(4, (lang.percentage / totalPct) * barW);
      const seg = `<rect x="${24 + cursorX}" y="168" width="${Math.min(w, barW - cursorX)}" height="6" fill="${lang.color}"/>`;
      cursorX += w;
      return seg;
    })
    .join("");

  // Properly spaced 2-item legend so names never collide or overflow
  const langLegend =
    languages.length > 0
      ? languages
          .slice(0, 2)
          .map((lang, idx) => {
            const x = 24 + idx * 144;
            const label = truncate(lang.name, 12);
            return `<rect x="${x}" y="186" width="7" height="7" rx="1" fill="${lang.color}"/>
      <text x="${x + 12}" y="193" fill="${muted}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5">${escapeXml(label)} ${lang.percentage}%</text>`;
          })
          .join("")
      : `<text x="24" y="193" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10">No authored language data</text>`;

  const axesSvg = insights.scoreAxes
    .map((axis, idx) => {
      const y = 78 + idx * 24;
      const ratio = axis.max > 0 ? axis.score / axis.max : 0;
      const fillW = Math.max(2, Math.round(ratio * 84));
      return `
      <text x="356" y="${y}" fill="${muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="10.5">${escapeXml(axis.label)}</text>
      <rect x="488" y="${y - 7}" width="84" height="4.5" rx="1" fill="${track}"/>
      <rect x="488" y="${y - 7}" width="${fillW}" height="4.5" rx="1" fill="${idx === 0 ? accent : ink}"/>
      <text x="616" y="${y}" text-anchor="end" fill="${ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" font-weight="500">${axis.score}/${axis.max}</text>`;
    })
    .join("");

  const footerText = escapeXml(
    truncate(`${insights.rhythm} · ${insights.hygiene.licenseCoverage}% licensed`, 38)
  );

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="220" viewBox="0 0 640 220" role="img" aria-label="GitPulse brief for ${handle}">
  <title>GitPulse — ${displayName} (${handle})</title>
  <rect x="0.5" y="0.5" width="639" height="219" rx="6" fill="${bg}" stroke="${border}"/>
  <line x1="332" y1="20" x2="332" y2="200" stroke="${border}"/>

  <!-- Left column -->
  <text x="24" y="34" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5">gitpulse / ${handle}</text>
  <text x="24" y="64" fill="${ink}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="23" font-weight="600" letter-spacing="-0.02em">${displayName}</text>
  <text x="24" y="84" fill="${muted}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="12">${archetype}</text>

  <!-- Inline metric well -->
  <rect x="24" y="102" width="280" height="48" rx="4" fill="${panel}" stroke="${border}"/>
  <line x1="117" y1="112" x2="117" y2="140" stroke="${border}"/>
  <line x1="210" y1="112" x2="210" y2="140" stroke="${border}"/>

  <text x="36" y="120" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9.5">Stars</text>
  <text x="36" y="138" fill="${ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="14" font-weight="600">${escapeXml(formatCompactNumber(insights.authenticStars))}</text>

  <text x="129" y="120" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9.5">Originals</text>
  <text x="129" y="138" fill="${ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="14" font-weight="600">${insights.authoredReposCount}</text>

  <text x="222" y="120" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9.5">Followers</text>
  <text x="222" y="138" fill="${ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="14" font-weight="600">${escapeXml(formatCompactNumber(user.followers))}</text>

  <!-- Languages -->
  <clipPath id="gp-lang-clip">
    <rect x="24" y="168" width="${barW}" height="6" rx="1"/>
  </clipPath>
  <rect x="24" y="168" width="${barW}" height="6" rx="1" fill="${track}"/>
  <g clip-path="url(#gp-lang-clip)">${langSegments}</g>
  ${langLegend}

  <!-- Right column: score breakdown -->
  <text x="356" y="34" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5">Index score</text>
  <text x="616" y="34" text-anchor="end" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5">${escapeXml(lastActive)}</text>

  <text x="356" y="57" fill="${ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="20" font-weight="600">${insights.healthScore}<tspan fill="${subtle}" font-size="12" font-weight="400"> / 100</tspan></text>
  <rect x="576" y="40" width="40" height="20" rx="3" fill="${panel}" stroke="${border}"/>
  <text x="596" y="54" text-anchor="middle" fill="${accent}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" font-weight="600">${escapeXml(insights.grade)}</text>

  ${axesSvg}

  <line x1="356" y1="184" x2="616" y2="184" stroke="${border}"/>
  <text x="356" y="200" fill="${subtle}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10">${footerText}</text>
</svg>`;

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
