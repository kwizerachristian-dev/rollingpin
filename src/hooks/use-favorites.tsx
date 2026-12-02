import { useCallback, useSyncExternalStore } from "react";

const KEY = "chef-eric-favourites";
const listeners = new Set<() => void>();
let cache: string | null = null;

function hasLocalStorage(): boolean {
  try {
    return (
      typeof window !== "undefined" &&
      typeof window.localStorage !== "undefined" &&
      typeof window.localStorage.getItem === "function" &&
      typeof window.localStorage.setItem === "function"
    );
  } catch {
    return false;
  }
}

function read(): string {
  if (!hasLocalStorage()) return cache ?? "[]";
  try {
    cache = window.localStorage.getItem(KEY) ?? "[]";
    return cache;
  } catch {
    return cache ?? "[]";
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(cb);
    };
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = e.newValue ?? "[]";
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, () => cache ?? read(), () => "[]");
  let ids: string[] = [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) ids = parsed.filter((x): x is string => typeof x === "string");
  } catch {
    ids = [];
  }
  const toggle = useCallback((id: string) => {
    let cur: string[] = [];
    try {
      const parsed = JSON.parse(read());
      if (Array.isArray(parsed)) cur = parsed.filter((x): x is string => typeof x === "string");
    } catch {
      cur = [];
    }
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    const serialized = JSON.stringify(next);
    if (hasLocalStorage()) {
      try {
        window.localStorage.setItem(KEY, serialized);
      } catch {
        // Ignore storage quota or restricted context errors while updating in-memory state.
      }
    }
    cache = serialized;
    listeners.forEach((l) => l());
  }, []);
  return { ids, isFav: (id: string) => ids.includes(id), toggle };
}
