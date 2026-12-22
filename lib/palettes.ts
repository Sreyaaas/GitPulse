import type { CSSProperties } from "react";
import { hash } from "./hash";

/** Flat ink colours, picked to sit next to each other like a screen print. */
export interface Palette {
  id: string;
  name: string;
  bg: string;
  a: string;
  b: string;
  c: string;
  ink: string;
  /** Light colour that stays readable on `ink` and `c`. */
  pale: string;
}

export const PALETTES: Palette[] = [
  { id: "bubblegum", name: "Bubblegum", bg: "#ff9fd0", a: "#ee2b1c", b: "#ffc31f", c: "#2350e8", ink: "#2b0a2e", pale: "#ffe3f1" },
  { id: "marigold", name: "Marigold", bg: "#ffb91a", a: "#e8341a", b: "#ff9fd0", c: "#0c6b50", ink: "#2c1206", pale: "#fff0c4" },
  { id: "pool", name: "Pool", bg: "#86c8ff", a: "#ff4a1c", b: "#ffe04a", c: "#1a34a8", ink: "#0b1542", pale: "#def0ff" },
  { id: "mint", name: "Mint", bg: "#86dfb0", a: "#ff3b7d", b: "#ffd038", c: "#0b6a50", ink: "#07291f", pale: "#d9f7e6" },
  { id: "clementine", name: "Clementine", bg: "#ff8038", a: "#9b3df0", b: "#ffd6ea", c: "#a3122e", ink: "#2e0713", pale: "#ffe6d6" },
  { id: "lilac", name: "Lilac", bg: "#c2a5ff", a: "#f2351d", b: "#ffd84a", c: "#38209a", ink: "#1b0c40", pale: "#ece2ff" },
];

/** Unlocked by finding every hidden track. */
export const GOLD: Palette = {
  id: "gold", name: "Gold pressing", bg: "#e9b949", a: "#8a5a00", b: "#fff2c2", c: "#5c3a00", ink: "#241700", pale: "#fff2c2",
};

export function paletteFor(name: string): Palette {
  return PALETTES[hash(name.toLowerCase()) % PALETTES.length];
}

export function paletteVars(p: Palette): CSSProperties {
  return { "--bg": p.bg, "--a": p.a, "--b": p.b, "--c": p.c, "--ink": p.ink, "--pale": p.pale } as CSSProperties;
}
