import { useEffect, useState } from "react";

export interface RouteInfo {
  path: string;
  segments: string[];
  query: URLSearchParams;
}

function readHash(): string {
  if (typeof window === "undefined") return "/";
  const raw = window.location.hash.replace(/^#/, "");
  return raw || "/";
}

export function parsePath(path: string): RouteInfo {
  const [pathname, search = ""] = path.split("?");
  const clean = pathname.replace(/^\/+|\/+$/g, "");
  return {
    path: pathname || "/",
    segments: clean ? clean.split("/") : [],
    query: new URLSearchParams(search),
  };
}

export function navigate(path: string): void {
  const next = path.startsWith("#") ? path : `#${path.startsWith("/") ? path : `/${path}`}`;
  if (window.location.hash === next) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = next;
  }
}

export function useRoute(): RouteInfo {
  const [hash, setHash] = useState(readHash);
  useEffect(() => {
    const onChange = () => setHash(readHash());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return parsePath(hash);
}

export function roleHome(role: "student" | "parent"): string {
  if (role === "parent") return "/parent";
  return "/home";
}

export function landingPath(role: "student" | "parent", landing: string): string {
  if (role === "parent") {
    if (landing === "parent/progress") return "/parent/progress";
    if (landing === "parent/reminders") return "/parent/reminders";
    if (landing === "parent/settings") return "/parent/settings";
    return "/parent";
  }
  const allowed = ["home", "subjects", "work", "learning", "arena", "assistant", "progress", "grades", "reminders", "settings"];
  return allowed.includes(landing) ? `/${landing}` : "/home";
}
