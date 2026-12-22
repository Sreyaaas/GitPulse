"use client";
import type { LoadResult } from "@/lib/github";
import { paletteFor } from "@/lib/palettes";
import { useMounted } from "@/lib/store";
import { Vinyl } from "./Art";
import { SearchBox, Shell } from "./Shell";

export function Loading({ name }: { name?: string }) {
  return (
    <Shell palette={name ? paletteFor(name) : undefined}>
      <div className="press fat" role="status">
        <Vinyl name={name ?? "gitpulse"} speed={1} />
        {name ? `Pressing ${name}…` : "Pressing the record…"}
      </div>
    </Shell>
  );
}

export function Lost({ name, result }: { name: string; result: Extract<LoadResult, { ok: false }> }) {
  const mounted = useMounted();
  const at = mounted && result.resetAt ? new Date(result.resetAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : null;
  const copy = {
    not_found: ["Never heard of them.", `There is no GitHub account called ${name}. Check the spelling and try again.`],
    invalid: ["That's not a name.", "GitHub usernames only use letters, numbers and single hyphens."],
    rate_limited: ["Too much encore.", `GitHub allows 60 lookups an hour from one connection, and yours are used up. ${at ? `They come back at ${at}.` : "Try again within the hour."}`],
    network: ["Lost the signal.", "GitHub did not answer. Check your connection, then reload the page."],
  }[result.reason];
  return (
    <Shell palette={paletteFor(name)}>
      <section className="lost">
        <h1 className="fat">{copy[0]}</h1>
        <p>{copy[1]}</p>
        <SearchBox />
      </section>
    </Shell>
  );
}
