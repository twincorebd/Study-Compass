const DAY = 86_400_000;

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

export function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function atTime(date: Date, hour: number, minute = 0): Date {
  const next = new Date(date);
  next.setHours(hour, minute, 0, 0);
  return next;
}

/** ISO datetime for a day offset from today at a local hour. */
export function isoAt(dayOffset: number, hour = 17, minute = 0, now = new Date()): string {
  return atTime(addDays(now, dayOffset), hour, minute).toISOString();
}

export function toDayKey(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function monthKey(value: string | Date = new Date()): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function formatDate(value: string | Date, opts?: Intl.DateTimeFormatOptions): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-GB", opts ?? { weekday: "short", day: "numeric", month: "short" }).format(d);
}

export function formatShort(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(d);
}

export function formatTime(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).format(d);
}

export function formatDateTime(value: string | Date): string {
  return `${formatDate(value)} · ${formatTime(value)}`;
}

export function daysUntil(value: string | Date): number {
  const target = startOfDay(typeof value === "string" ? new Date(value) : value).getTime();
  return Math.round((target - startOfDay(new Date()).getTime()) / DAY);
}

export function dueLabel(value: string): string {
  const days = daysUntil(value);
  if (days < 0) return `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `${days} days left`;
}

export function isOverdue(value: string): boolean {
  return daysUntil(value) < 0;
}

export function isThisWeek(value: string | Date): boolean {
  const d = typeof value === "string" ? new Date(value) : value;
  const start = startOfDay(new Date());
  start.setDate(start.getDate() - 6);
  return d.getTime() >= start.getTime();
}

export function isToday(value: string | Date): boolean {
  return toDayKey(value) === toDayKey(new Date());
}

export function lastNDays(n: number): Date[] {
  const days: Date[] = [];
  for (let i = n - 1; i >= 0; i--) days.push(startOfDay(addDays(new Date(), -i)));
  return days;
}

export function weekdayShort(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(date);
}

export function hhmm(value: string): string {
  return value.length >= 5 ? value.slice(0, 5) : value;
}

export function humanDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!m) return `${h} h`;
  return `${h} h ${m} min`;
}

export function relativeTime(value: string): string {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(value);
}

/** combine a test due date with a lead time + local time-of-day */
export function reminderFireAt(due: string, leadDays: number, time: string): Date {
  const [hours, minutes] = time.split(":").map(Number);
  const d = new Date(due);
  d.setDate(d.getDate() - leadDays);
  d.setHours(hours || 0, minutes || 0, 0, 0);
  return d;
}

export function localTimeInput(date = new Date()): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function dateInputValue(value: string): string {
  const d = new Date(value);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function timeInputValue(value: string): string {
  const d = new Date(value);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function combineDateTime(dateStr: string, timeStr: string): string {
  const d = new Date(`${dateStr}T${timeStr || "17:00"}:00`);
  return d.toISOString();
}

export function uid(prefix = "id"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function studyStreak(dates: Array<string | Date>): number {
  const keys = new Set(dates.map((d) => toDayKey(d)));
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const day = toDayKey(addDays(new Date(), -i));
    if (keys.has(day)) streak++;
    else if (i === 0) continue;
    else break;
  }
  if (!keys.has(toDayKey(new Date())) && streak > 0) {
    // yesterday still counts as a live streak
    return streak;
  }
  return streak;
}

export function percent(part: number, total: number): number {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

export function scoreTone(value: number): "good" | "warn" | "bad" {
  if (value >= 80) return "good";
  if (value >= 60) return "warn";
  return "bad";
}
