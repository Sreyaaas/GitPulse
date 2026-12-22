import type { Metadata } from "next";
import { ClashForm, ClashGate } from "@/components/ClashView";
import { Shell } from "@/components/Shell";
import { cleanName, isValidName, loadProfile } from "@/lib/github";
import { PALETTES } from "@/lib/palettes";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => cleanName((Array.isArray(v) ? v[0] : v) ?? "");

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = await searchParams;
  const [a, b] = [one(q.a), one(q.b)];
  return {
    title: a && b ? `${a} vs ${b}` : "Clash",
    description: "Two GitHub years on two decks with a crossfader, settled over seven rounds.",
    ...(isValidName(a) && isValidName(b) ? { openGraph: { images: [{ url: `/api/og/clash?a=${a}&b=${b}`, width: 1200, height: 630, alt: `${a} against ${b} on two records` }] }, twitter: { card: "summary_large_image" as const } } : {}),
  };
}

export default async function ComparePage({ searchParams }: Props) {
  const q = await searchParams;
  const [a, b] = [one(q.a), one(q.b)];
  if (!a || !b)
    return (
      <Shell palette={PALETTES[2]}>
        <section className="lost">
          <h1 className="fat">Two decks. One winner.</h1>
          <p>Name two developers. Their years play at the same tempo while you ride the crossfader, and seven rounds decide it.</p>
          <ClashForm a={a} b={b} />
        </section>
      </Shell>
    );
  const [left, right] = await Promise.all([loadProfile(a), loadProfile(b)]);
  return <ClashGate key={`${a}-${b}`} a={a} b={b} left={left} right={right} />;
}
