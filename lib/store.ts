"use client";
import { useCallback, useSyncExternalStore } from "react";

/** localStorage as a tiny shared store. Server render always sees the fallback. */
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();
const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

export function getStored<T>(key: string, fallback: T): T {
  const raw = read(key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: unknown = fallback;
  try {
    if (raw !== null) value = JSON.parse(raw);
  } catch {
    /* corrupted entry: use the fallback */
  }
  cache.set(key, { raw, value });
  return value as T;
}

export function setStored<T>(key: string, value: T) {
  const raw = JSON.stringify(value);
  try {
    localStorage.setItem(key, raw);
  } catch {
    memory.set(key, raw);
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
};

/** `fallback` must be a stable reference. */
export function useStored<T>(key: string, fallback: T): [T, (v: T) => void] {
  const value = useSyncExternalStore(subscribe, () => getStored(key, fallback), () => fallback);
  const set = useCallback((v: T) => setStored(key, v), [key]);
  return [value, set];
}

const never = () => () => {};
/** True only in the browser, without a hydration mismatch. */
export const useMounted = () => useSyncExternalStore(never, () => true, () => false);

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
