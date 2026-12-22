import { clashCover, homeCover } from "@/lib/cover";
import { cleanName, isValidName } from "@/lib/github";

/** File-based Open Graph images cannot read the query string, so Clash links use this route. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const [a, b] = [cleanName(q.get("a") ?? ""), cleanName(q.get("b") ?? "")];
  return isValidName(a) && isValidName(b) ? clashCover(a, b) : homeCover();
}
