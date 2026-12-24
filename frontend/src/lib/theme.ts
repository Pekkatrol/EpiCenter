import { useSyncExternalStore } from "react";

const root = document.documentElement;
const listeners = new Set<() => void>();

function toggleTheme() {
  const dark = !root.classList.contains("dark");
  root.classList.toggle("dark", dark);
  root.classList.toggle("light", !dark);
  localStorage.setItem("theme", dark ? "dark" : "light");
  for (const notify of listeners) notify();
}

export function useTheme() {
  const isDark = useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => root.classList.contains("dark"),
  );
  return { isDark, toggleTheme };
}
