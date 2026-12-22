import { COVER, homeCover, profileCover } from "@/lib/cover";
import { cleanName, isValidName } from "@/lib/github";

export const alt = "A year on GitHub, pressed on vinyl";
export const size = COVER;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const name = cleanName(decodeURIComponent((await params).username));
  return isValidName(name) ? profileCover(name) : homeCover();
}
