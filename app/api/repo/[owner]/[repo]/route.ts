import { NextRequest, NextResponse } from "next/server";
import { getRepoReadmeAndDetails } from "@/lib/github/api";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ owner: string; repo: string }> }
) {
  const { owner, repo } = await context.params;
  const details = await getRepoReadmeAndDetails(owner, repo);

  if (!details) {
    return NextResponse.json(
      { error: "Repository details unavailable or rate-limited." },
      { status: 404 }
    );
  }

  return NextResponse.json(details, {
    headers: {
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
