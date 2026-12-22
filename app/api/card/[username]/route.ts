import { card } from "@/lib/embed";
import { cleanName } from "@/lib/github";

export async function GET(req: Request, { params }: { params: Promise<{ username: string }> }) {
  return card(cleanName((await params).username), new URL(req.url).searchParams.get("ink"));
}
