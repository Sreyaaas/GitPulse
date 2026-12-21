import { NextRequest } from "next/server";
import { getGitHubData } from "@/lib/github/api";
import { generateInsights } from "@/lib/github/parser";
import { escapeXml } from "@/lib/github/utils";

export const runtime = "nodejs";

function renderBadgeSvg(label: string, value: string, accent: string, dark: boolean): string {
  const safeLabel = escapeXml(label);
  const safeValue = escapeXml(value);

  const labelWidth = Math.max(66, Math.round(label.length * 6.8 + 20));
  const valueWidth = Math.max(70, Math.round(value.length * 6.6 + 22));
  const totalWidth = labelWidth + valueWidth;

  const leftBg = dark ? "#161618" : "#141413";
  const leftText = "#F6F5F1";
  const rightBg = dark ? "#232327" : "#F6F5F1";
  const rightText = dark ? "#F4F4F2" : "#141413";
  const border = dark ? "#323236" : "#D6D3CB";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="24" viewBox="0 0 ${totalWidth} 24" role="img" aria-label="${safeLabel}: ${safeValue}">
  <title>${safeLabel}: ${safeValue}</title>
  <rect x="0.5" y="0.5" width="${totalWidth - 1}" height="23" rx="4" fill="${rightBg}" stroke="${border}"/>
  <path d="M4.5 0.5H${labelWidth}V23.5H4.5C2.29 23.5 0.5 21.71 0.5 19.5V4.5C0.5 2.29 2.29 0.5 4.5 0.5Z" fill="${leftBg}"/>
  <rect x="${labelWidth}" y="0.5" width="2.5" height="23" fill="${accent}"/>
  <text x="${labelWidth / 2}" y="16" text-anchor="middle" fill="${leftText}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="600" letter-spacing="0.02em">${safeLabel}</text>
  <text x="${labelWidth + valueWidth / 2 + 1}" y="16" text-anchor="middle" fill="${rightText}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="600">${safeValue}</text>
</svg>`;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const theme = request.nextUrl.searchParams.get("theme") === "dark" ? "dark" : "light";
  const dark = theme === "dark";
  const accent = dark ? "#E05D42" : "#C84B31";

  const result = await getGitHubData(username);

  if (!result.ok) {
    const label = result.reason === "rate_limited" ? "rate limited" : "unavailable";
    const svg = renderBadgeSvg("gitpulse", label, "#71717A", dark);
    return new Response(svg, {
      status: result.reason === "not_found" ? 404 : 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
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
