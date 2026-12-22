import { COVER, homeCover } from "@/lib/cover";

export const alt = "GitPulse: your GitHub has a beat";
export const size = COVER;
export const contentType = "image/png";

export default function Image() {
  return homeCover();
}
