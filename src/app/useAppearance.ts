import { useEffect, useState } from "react";
import type { Settings } from "../types";

export function useAppearance(settings?: Settings): "light" | "dark" {
  const mode = settings?.theme ?? "light";
  const [systemDark, setSystemDark] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    if (!window.matchMedia) return;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }, []);

  const effective = mode === "system" ? (systemDark ? "dark" : "light") : mode;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = effective;
    root.dataset.accent = settings?.accent ?? "indigo";
    root.dataset.font = settings?.fontSize ?? "medium";
    root.dataset.density = settings?.density ?? "standard";
    root.style.colorScheme = effective;
  }, [effective, settings?.accent, settings?.fontSize, settings?.density]);

  return effective;
}
