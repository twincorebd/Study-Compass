import type { CSSProperties, ReactNode } from "react";

export type IconName =
  | "compass"
  | "home"
  | "book"
  | "check-square"
  | "play"
  | "graduation"
  | "chart"
  | "settings"
  | "user"
  | "users"
  | "calendar"
  | "clock"
  | "bell"
  | "plus"
  | "chevron-down"
  | "chevron-left"
  | "chevron-right"
  | "arrow-right"
  | "arrow-up"
  | "arrow-left"
  | "sun"
  | "moon"
  | "monitor"
  | "palette"
  | "grid"
  | "list"
  | "x"
  | "trash"
  | "pencil"
  | "search"
  | "send"
  | "sparkles"
  | "brain"
  | "layers"
  | "trophy"
  | "flame"
  | "target"
  | "timer"
  | "lock"
  | "log-out"
  | "menu"
  | "check"
  | "alert"
  | "refresh"
  | "table"
  | "eye"
  | "star"
  | "lightbulb"
  | "flask"
  | "calculator"
  | "globe"
  | "code"
  | "book-open"
  | "clipboard"
  | "pie"
  | "rocket"
  | "filter"
  | "mail"
  | "keyboard"
  | "music"
  | "volume"
  | "volume-x"
  | "pause";

const PATHS: Record<IconName, ReactNode> = {
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2.2 5-4.8 2 2.2-5z" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2" />
    </>
  ),
  home: <path d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-4.5v-6h-5v6H5a1 1 0 01-1-1z" />,
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z" />
      <path d="M4 18.5V5.5M8 7h8M8 11h5" />
    </>
  ),
  "check-square": (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8.5 12.5l2.5 2.5 4.5-5" />
    </>
  ),
  play: <path d="M8 5.5l10 6.5-10 6.5z" />,
  graduation: (
    <>
      <path d="M3 9l9-4 9 4-9 4z" />
      <path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" />
      <path d="M21 9v5" />
    </>
  ),
  chart: (
    <>
      <path d="M5 20V10M12 20V4M19 20v-7" />
      <path d="M3 20h18" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.2a1.7 1.7 0 00-1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.2a1.7 1.7 0 001.5-1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3h.1a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.2a1.7 1.7 0 001 1.5h.1a1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9v.1a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.2a1.7 1.7 0 00-1.5 1z" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-3.5 3.6-6 8-6s8 2.5 8 6" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.2 2.9-5.5 6.5-5.5s6.5 2.3 6.5 5.5" />
      <path d="M16 4.8a3.5 3.5 0 010 6.4M18 14.8c2.1.7 3.5 2.3 3.5 4.4" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  bell: (
    <>
      <path d="M18 9a6 6 0 10-12 0c0 5-2 6-2 6h16s-2-1-2-6" />
      <path d="M10 20a2.2 2.2 0 004 0" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  "chevron-down": <path d="M6 9l6 6 6-6" />,
  "chevron-left": <path d="M15 6l-6 6 6 6" />,
  "chevron-right": <path d="M9 6l6 6-6 6" />,
  "arrow-right": <path d="M4 12h16M14 6l6 6-6 6" />,
  "arrow-left": <path d="M20 12H4M10 6l-6 6 6 6" />,
  "arrow-up": <path d="M12 20V4M6 10l6-6 6 6" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z" />,
  monitor: (
    <>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 000 18c1.5 0 2-1 2-2s-.7-2 0-2.7c.8-.8 3.5.6 4.8-.7A9 9 0 0012 3z" />
      <circle cx="7.5" cy="10" r="1" />
      <circle cx="10" cy="7" r="1" />
      <circle cx="14" cy="7" r="1" />
      <circle cx="16.8" cy="9.8" r="1" />
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </>
  ),
  list: <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20l4.5-1 10-10a2.5 2.5 0 00-3.5-3.5l-10 10z" />
      <path d="M14.5 6.5l3 3" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21" />
    </>
  ),
  send: <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" />,
  sparkles: (
    <>
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5z" />
      <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
      <path d="M5 3l.6 1.7L7.5 5.3l-1.9.6L5 7.5l-.6-1.6L2.5 5.3l1.9-.6z" />
    </>
  ),
  brain: (
    <>
      <path d="M9.5 4a3 3 0 00-3 3v.2A3.3 3.3 0 004 10.4c0 1 .5 2 1.2 2.6a3 3 0 001.4 5.4A3 3 0 0012 20V4.8A2.8 2.8 0 009.5 4z" />
      <path d="M14.5 4a3 3 0 013 3v.2a3.3 3.3 0 012.5 3.2c0 1-.5 2-1.2 2.6a3 3 0 01-1.4 5.4A3 3 0 0112 20" />
    </>
  ),
  layers: <path d="M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16.5l9 5 9-5" />,
  trophy: (
    <>
      <path d="M8 4h8v5a4 4 0 01-8 0z" />
      <path d="M8 6H4v2a3 3 0 003 3M16 6h4v2a3 3 0 01-3 3M12 13v5M8 21h8M9 18h6" />
    </>
  ),
  flame: <path d="M12 22c4 0 6.5-2.5 6.5-6 0-2.5-1.5-4.5-3-6.5-.6 2-1.7 2.8-2.7 3.2.4-2.6-.6-5.6-3.3-7.7.2 3.3-4 5.7-4 11C5.5 19.5 8 22 12 22z" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  timer: (
    <>
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 10v3.5l2 1.5M9 2h6M12 2v3" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="10.5" rx="2.5" />
      <path d="M8 10V7a4 4 0 018 0v3" />
    </>
  ),
  "log-out": <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  check: <path d="M4 12.5l5 5L20 6.5" />,
  alert: (
    <>
      <path d="M12 3.5l9 16H3z" />
      <path d="M12 9v5M12 17.5v.01" />
    </>
  ),
  refresh: <path d="M20 11a8 8 0 10-2.4 5.7M20 4v7h-7" />,
  table: (
    <>
      <rect x="3.5" y="4" width="17" height="16" rx="2" />
      <path d="M3.5 9.5h17M3.5 15h17M9.5 9.5V20M15 9.5V20" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  star: <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.2-.9z" />,
  lightbulb: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0012 3z" />
    </>
  ),
  flask: (
    <>
      <path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 006.3 21h11.4a2 2 0 001.8-2.5L14 9V3" />
      <path d="M7.5 15h9" />
    </>
  ),
  calculator: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2.5" />
      <path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h4" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
    </>
  ),
  code: <path d="M8 6l-5 6 5 6M16 6l5 6-5 6M14 4l-4 16" />,
  "book-open": (
    <>
      <path d="M12 6.5c-1.8-1.7-4.3-2-7-2v14c2.7 0 5.2.3 7 2 1.8-1.7 4.3-2 7-2V4.5c-2.7 0-5.2.3-7 2z" />
      <path d="M12 6.5V20.5" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5" y="4.5" width="14" height="17" rx="2.5" />
      <path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h4" />
    </>
  ),
  pie: (
    <>
      <path d="M12 3a9 9 0 109 9h-9z" />
      <path d="M15 3.5A8.5 8.5 0 0120.5 9H15z" />
    </>
  ),
  rocket: (
    <>
      <path d="M13 4c3-2 7-1 7-1s1 4-1 7l-4.5 4.5-5-5z" />
      <path d="M9.5 14.5L4 20M7 17l-3 3M14 10l.01.01" />
    </>
  ),
  filter: <path d="M3 5h18l-7 8v6l-4 2v-8z" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M4 7l8 6 8-6" />
    </>
  ),
  keyboard: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
      <path d="M6 9.5h.01M9 9.5h.01M12 9.5h.01M15 9.5h.01M18 9.5h.01M6 12.5h.01M9 12.5h.01M12 12.5h.01M15 12.5h.01M18 12.5h.01M7 15.5h10" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V5.5l11-2V16" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="17.5" cy="16" r="2.5" />
    </>
  ),
  volume: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" />
    </>
  ),
  "volume-x": (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </>
  ),
  pause: <path d="M8 5.5v13M16 5.5v13" />,
};

export function Icon({
  name,
  size = 20,
  className,
  style,
  filled = false,
}: {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
  filled?: boolean;
}) {
  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
