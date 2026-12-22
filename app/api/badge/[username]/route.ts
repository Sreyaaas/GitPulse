import { badge } from "@/lib/embed";
import { cleanName } from "@/lib/github";

export async function GET(_: Request, { params }: { params: Promise<{ username: string }> }) {
  return badge(cleanName((await params).username));
}
