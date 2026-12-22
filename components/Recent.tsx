"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStored } from "@/lib/store";
import { WALL } from "@/lib/wall";

const NONE: string[] = [];

export function Recent() {
  const router = useRouter();
  const [recent] = useStored<string[]>("gp_recent", NONE);
  return (
    <div className="recent">
      <button className="link" onClick={() => router.push(`/pulse/${WALL[Math.floor(Math.random() * WALL.length)]}`)}>Surprise me</button>
      {recent.slice(0, 3).map((n) => <Link key={n} href={`/pulse/${n}`} prefetch={false}>{n}</Link>)}
    </div>
  );
}
