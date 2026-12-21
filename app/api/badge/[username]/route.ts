import { NextRequest } from "next/server";
import { getGitHubData } from "@/lib/github/api";
import { generateInsights } from "@/lib/github/parser";
import { escapeXml } from "@/lib/github/utils";

export const runtime = "nodejs";

function renderBadgeSvg(label: string, value: string, accent: string, dark: boolean): string {
  const safeLabel = escapeXml(label);
  const safeValue = escapeXml(value);

  const labelWidth = Math.max(66, Math.round(label.length * 6.8 + 20));
  const valueWidth = Math.max(76, Math.round(value.length * 6.6 + 22));
  const totalWidth = labelWidth + valueWidth;

  const leftBg = dark ? "#161B22" : "#16181D";
  const leftText = "#F6F7F9";
  const rightBg = dark ? "#0D1117" : "#FFFFFF";
  const rightText = dark ? "#E6EDF3" : "#16181D";
  const border = dark ? "#2B333D" : "#D0D7DE";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="22" viewBox="0 0 ${totalWidth} 22" role="img" aria-label="${safeLabel}: ${safeValue}">
  <title>${safeLabel}: ${safeValue}</title>
  <rect x="0.5" y="0.5" width="${totalWidth - 1}" height="21" rx="3" fill="${rightBg}" stroke="${border}"/>
  <path d="M3.5 0.5H${labelWidth}V21.5H3.5C1.84 21.5 0.5 20.16 0.5 18.5V3.5C0.5 1.84 1.84 0.5 3.5 0.5Z" fill="${leftBg}"/>
  <rect x="${labelWidth}" y="0.5" width="2" height="21" fill="${accent}"/>
  <text x="${labelWidth / 2}" y="14.5" text-anchor="middle" fill="${leftText}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="500">${safeLabel}</text>
  <text x="${labelWidth + valueWidth / 2 + 1}" y="14.5" text-anchor="middle" fill="${rightText}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="500">${safeValue}</text>
</svg>`;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const dark = request.nextUrl.searchParams.get("theme") === "dark";
  const accent = dark ? "#58A6FF" : "#0B57D0";

  const result = await getGitHubData(username);

  if (!result.ok) {
    const label = result.reason === "rate_limited" ? "rate limited" : "unavailable";
    const svg = renderBadgeSvg("gitpulse", label, "#697381", dark);
    return new Response(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    });
  }

  const { user, repos, events } = result.data;
  const insights = generateInsights(user, repos, events);
  const value = `${insights.healthScore}/100 · ${insights.grade}`;
  const svg = renderBadgeSvg("gitpulse", value, accent, dark);

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
