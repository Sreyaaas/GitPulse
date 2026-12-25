import type { Metadata } from "next";
import { getGitHubData } from "@/lib/github/api";
import { calculateLanguages } from "@/lib/github/language";
import { generateInsights } from "@/lib/github/parser";
import { safeDecodeURIComponent } from "@/lib/github/utils";
import ProfileHeader from "@/components/pulse/ProfileHeader";
import SignalsMatrix from "@/components/pulse/SignalsMatrix";
import ActivityRhythm from "@/components/pulse/ActivityRhythm";
import SkillDNA from "@/components/pulse/SkillDNA";
import RepositorySection from "@/components/pulse/RepositorySection";
import RecentActivity from "@/components/pulse/RecentActivity";
import ExportCard from "@/components/pulse/ExportCard";
import PulseNavbar from "@/components/pulse/PulseNavbar";
import RecentTracker from "@/components/pulse/RecentTracker";
import ErrorState from "@/components/pulse/ErrorState";
import Footer from "@/components/layout/Footer";

interface Props {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const decoded = safeDecodeURIComponent(username);
  if (!decoded) {
    return {
      title: "Invalid Username",
      description: "The requested GitHub username contains invalid URL encoding.",
    };
  }
  return {
    title: `@${decoded} — Developer Dossier`,
    description: `GitPulse engineering dossier for @${decoded}: transparent 5-axis score, repository hygiene audit, activity cadence, and embeddable README cards.`,
  };
}

export default async function PulsePage({ params }: Props) {
  const { username } = await params;
  const decoded = safeDecodeURIComponent(username);

  if (!decoded) {
    return (
      <ErrorState
        username={username}
        reason="invalid_username"
        message="The requested username contains invalid URL encoding."
      />
    );
  }

  const result = await getGitHubData(decoded);

  if (!result.ok) {
    return (
      <ErrorState
        username={decoded}
        reason={result.reason}
        message={result.message}
        resetAt={result.resetAt}
      />
    );
  }

  const { user, repos, events, isPartialRepoSample } = result.data;
  const languages = calculateLanguages(repos);
  const insights = generateInsights(user, repos, events);

  return (
    <div className="min-h-screen flex flex-col">
      <PulseNavbar githubUrl={user.html_url} username={user.login} />
      <RecentTracker
        login={user.login}
        name={user.name}
        avatarUrl={user.avatar_url}
        score={insights.healthScore}
        grade={insights.grade}
        archetype={insights.archetype}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16 space-y-6 sm:space-y-8">
        {/* 1. Asymmetric Masthead + Transparent 5-Axis Score Ledger */}
        <ProfileHeader
          user={user}
          insights={insights}
          isPartialRepoSample={isPartialRepoSample}
        />

        {/* 2. Key Metrics Strip */}
        <SignalsMatrix insights={insights} />

        {/* 3. Language Footprint + Archetype & Hygiene Audit */}
        <SkillDNA languages={languages} insights={insights} />

        {/* 4. Public Activity Cadence */}
        <ActivityRhythm activity={insights.activity} />

        {/* 5. Interactive Repository Explorer + Live README Inspector */}
        <RepositorySection repos={repos} owner={user.login} />

        {/* 6. Filterable Event Stream */}
        <RecentActivity events={insights.recentEvents} />

        {/* 7. Export & Embed Studio (README SVG Card, Badge, Markdown, JSON, Print PDF) */}
        <ExportCard user={user} insights={insights} languages={languages} />
      </main>

      <Footer />
    </div>
  );
}