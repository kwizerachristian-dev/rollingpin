import { useCallback, useSyncExternalStore } from "react";

const KEY = "chef-eric-favourites";
const listeners = new Set<() => void>();
let cache: string | null = null;

function read(): string {
  if (typeof window === "undefined") return "[]";
  cache = window.localStorage.getItem(KEY) ?? "[]";
  return cache;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, () => cache ?? read(), () => "[]");
  const ids: string[] = JSON.parse(raw);
  const toggle = useCallback((id: string) => {
    const cur: string[] = JSON.parse(read());
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    window.localStorage.setItem(KEY, JSON.stringify(next));
    cache = JSON.stringify(next);
    listeners.forEach((l) => l());
  }, []);
  return { ids, isFav: (id: string) => ids.includes(id), toggle };
}
