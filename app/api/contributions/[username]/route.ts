import { cleanName, isValidName, loadCalendar } from "@/lib/github";

/** The calendar page has no CORS headers, so browsers read it through here. */
export async function GET(req: Request, { params }: { params: Promise<{ username: string }> }) {
  const name = cleanName((await params).username);
  const raw = new URL(req.url).searchParams.get("year");
  const year = raw ? Number(raw) : undefined;
  const valid = year === undefined || (Number.isInteger(year) && year >= 2007 && year <= new Date().getUTCFullYear());
  if (!isValidName(name) || !valid) return Response.json([], { status: 400 });
  const days = await loadCalendar(name, year);
  return Response.json(days, { headers: { "Cache-Control": days.length ? "public, s-maxage=1800, stale-while-revalidate=3600" : "no-store" } });
}
