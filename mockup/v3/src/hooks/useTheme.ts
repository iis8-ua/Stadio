import { useSyncExternalStore } from "react";

export type ThemeMode = "light" | "dark" | "system";

const STORAGE_KEY = "stadio.theme";

function readStoredMode(): ThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value === "dark" || value === "light" || value === "system") return value;
  } catch {
    /* almacenamiento no disponible */
  }
  return "light";
}

function systemPrefersDark(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

let mode: ThemeMode = readStoredMode();
const listeners = new Set<() => void>();

function isDarkMode(): boolean {
  return mode === "dark" || (mode === "system" && systemPrefersDark());
}

function applyTheme(): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", isDarkMode());
}

function emit(): void {
  applyTheme();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => {
    if (mode === "system") emit();
  };
  if (typeof media.addEventListener === "function") media.addEventListener("change", onChange);
  else if (typeof media.addListener === "function") media.addListener(onChange);
}

applyTheme();

export function getThemeMode(): ThemeMode {
  return mode;
}

export function setThemeMode(next: ThemeMode): void {
  mode = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* almacenamiento no disponible */
    }
  }
  emit();
}

export function useTheme() {
  const currentMode = useSyncExternalStore(subscribe, getThemeMode, getThemeMode);
  const isDark = currentMode === "dark" || (currentMode === "system" && systemPrefersDark());

  const toggleTheme = () => {
    setThemeMode(isDark ? "light" : "dark");
  };

  return {
    isDark,
    mode: currentMode,
    setMode: setThemeMode,
    toggleTheme,
  };
}
