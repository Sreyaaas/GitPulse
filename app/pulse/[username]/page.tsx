import type { Metadata } from "next";
import { ProfileGate } from "@/components/ProfileView";
import { cleanName, loadProfile } from "@/lib/github";

type Props = { params: Promise<{ username: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const name = cleanName(decodeURIComponent((await params).username));
  return { title: name, description: `Play ${name}'s year on GitHub as a beat, and see the repos, habits and commits behind it.` };
}

export default async function PulsePage({ params, searchParams }: Props) {
  const year = Number((await searchParams).year) || null;
  const name = cleanName(decodeURIComponent((await params).username));
  return <ProfileGate key={name} username={name} initial={await loadProfile(name)} year={year} />;
}
