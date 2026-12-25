import { NextRequest, NextResponse } from "next/server";
import { getRepoReadmeAndDetails } from "@/lib/github/api";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ owner: string; repo: string }> }
) {
  const { owner, repo } = await context.params;
  const result = await getRepoReadmeAndDetails(owner, repo);

  if (!result.ok) {
    const status =
      result.reason === "rate_limited"
        ? 429
        : result.reason === "invalid"
        ? 400
        : result.reason === "not_found"
        ? 404
        : 502;

    return NextResponse.json(
      {
        error: result.message,
        reason: result.reason,
        resetAt: result.resetAt,
      },
      { status }
    );
  }

  return NextResponse.json(result.data, {
    headers: {
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
