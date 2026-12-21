"use client";

import { useEffect } from "react";
import { saveRecentProfile } from "@/lib/storage";

export default function RecentTracker({
  login,
  name,
  avatarUrl,
  score,
  grade,
  archetype,
}: {
  login: string;
  name: string | null;
  avatarUrl: string;
  score: number;
  grade: string;
  archetype: string;
}) {
  useEffect(() => {
    saveRecentProfile({ login, name, avatarUrl, score, grade, archetype });
  }, [login, name, avatarUrl, score, grade, archetype]);

  return null;
}
