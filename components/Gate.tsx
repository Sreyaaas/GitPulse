"use client";
import { useEffect, useState } from "react";
import { loadProfile, type LoadResult } from "@/lib/github";

/**
 * The server shares one GitHub quota between all visitors. When it runs dry,
 * load the profile again from the visitor's own browser, which has its own.
 * Returns null while that retry is in flight.
 */
export function useProfile(username: string, initial: LoadResult): LoadResult | null {
  const retry = !initial.ok && (initial.reason === "rate_limited" || initial.reason === "network");
  const [result, setResult] = useState<LoadResult | null>(retry ? null : initial);
  useEffect(() => {
    if (!retry) return;
    let live = true;
    loadProfile(username).then((r) => live && setResult(r));
    return () => {
      live = false;
    };
  }, [retry, username]);
  return result;
}
