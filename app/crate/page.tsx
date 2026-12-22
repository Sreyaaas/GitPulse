import type { Metadata } from "next";
import { CrateView } from "@/components/CrateView";
import { CRATE_LANGS, SPANS, loadCrate } from "@/lib/crate";

export const metadata: Metadata = {
  title: "Crate",
  description: "Flip through the newest GitHub repos people are starring, like records in a shop.",
};

export default async function CratePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const lang = CRATE_LANGS.find((l) => l === q.lang) ?? "";
  const span = SPANS.find((s) => String(s.days) === q.days)?.days ?? 7;
  return <CrateView key={`${lang}-${span}`} initial={await loadCrate(lang, span)} lang={lang} span={span} />;
}
