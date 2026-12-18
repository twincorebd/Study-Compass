import type { AppState, ChallengeEntry, Grade, Profile } from "../types";
import { createSeedState, mergeSettings, settingsForRole } from "../data/seed";
import type { CloudProfileRow } from "../lib/supabase";

/**
 * One account's saved data in the `app_data` table: its profile and every list
 * item that belongs to it. A parent can also read and write their linked child's.
 */
export interface CloudDoc {
  v: 1;
  profile?: Partial<Profile>;
  subjects?: AppState["subjects"];
  work?: AppState["work"];
  reminders?: AppState["reminders"];
  reminderLog?: AppState["reminderLog"];
  decks?: AppState["decks"];
  personalNotes?: AppState["personalNotes"];
  attempts?: AppState["attempts"];
  assessments?: AppState["assessments"];
  sessions?: AppState["sessions"];
  activity?: AppState["activity"];
  pointsLog?: AppState["pointsLog"];
  challengeEntries?: { challengeId: string; entry: ChallengeEntry }[];
}

type StudentLists = "subjects" | "work" | "decks" | "personalNotes" | "attempts" | "assessments" | "sessions" | "activity" | "pointsLog";
type ProfileLists = "reminders" | "reminderLog";
const STUDENT_LISTS: StudentLists[] = ["subjects", "work", "decks", "personalNotes", "attempts", "assessments", "sessions", "activity", "pointsLog"];
const PROFILE_LISTS: ProfileLists[] = ["reminders", "reminderLog"];

const GRADES: Grade[] = [5, 7, 10];

function profileFromRow(row: CloudProfileRow, saved: Partial<Profile> | undefined, rows: CloudProfileRow[]): Profile {
  const words = row.name.trim().split(/\s+/);
  const child = row.linked_student_id ? rows.find((r) => r.id === row.linked_student_id) : undefined;
  const grade = GRADES.includes(row.grade as Grade) ? (row.grade as Grade) : 7;
  const base: Profile = {
    id: row.id,
    role: row.role,
    name: row.name,
    firstName: words[0],
    initials: (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase(),
    email: row.email,
    tagline: row.role === "student" ? `Grade ${grade} · Study Compass` : `Parent of ${child?.name.split(" ")[0] ?? "your child"}`,
    settings: settingsForRole(row.role),
    ...(row.role === "student" ? { grade } : {}),
  };
  return {
    ...base,
    ...(saved ?? {}),
    // These come from the server and can't be changed from the browser.
    id: row.id,
    role: row.role,
    email: row.email,
    linkedStudentId: row.role === "parent" ? row.linked_student_id ?? undefined : undefined,
    settings: mergeSettings(row.role, saved?.settings),
  };
}

/** The app state for a signed-in cloud account: the shared seed content plus this family's own data. */
export function buildCloudState(rows: CloudProfileRow[], docs: Record<string, CloudDoc | undefined>, selfId: string): AppState {
  const seed = createSeedState();
  const profiles = Object.fromEntries(rows.map((row) => [row.id, profileFromRow(row, docs[row.id]?.profile, rows)]));
  const gather = (key: StudentLists | ProfileLists): unknown[] =>
    rows.flatMap((row) => {
      const list = docs[row.id]?.[key];
      return Array.isArray(list) ? (list as unknown[]) : [];
    });
  const entries = rows.flatMap((row) => docs[row.id]?.challengeEntries ?? []);
  const lists = Object.fromEntries([...STUDENT_LISTS, ...PROFILE_LISTS].map((key) => [key, gather(key)]));
  return {
    ...seed,
    ...lists,
    activeProfileId: selfId,
    profiles,
    credentials: {},
    recovery: {},
    challenges: seed.challenges.map((challenge) => {
      const mine = entries.filter((item) => item.challengeId === challenge.id).map((item) => item.entry);
      const ids = new Set(mine.map((entry) => entry.studentId));
      return { ...challenge, entries: [...challenge.entries.filter((entry) => !ids.has(entry.studentId)), ...mine] };
    }),
  };
}

/** What to save for one account, or null if that profile isn't loaded. */
export function docFor(state: AppState, ownerId: string): CloudDoc | null {
  const profile = state.profiles[ownerId];
  if (!profile) return null;
  const doc: CloudDoc = { v: 1, profile };
  for (const key of STUDENT_LISTS) {
    (doc as unknown as Record<string, unknown>)[key] = (state[key] as { studentId?: string }[]).filter((item) => item.studentId === ownerId);
  }
  for (const key of PROFILE_LISTS) {
    (doc as unknown as Record<string, unknown>)[key] = (state[key] as { profileId: string }[]).filter((item) => item.profileId === ownerId);
  }
  doc.challengeEntries = state.challenges.flatMap((challenge) =>
    challenge.entries.filter((entry) => entry.studentId === ownerId).map((entry) => ({ challengeId: challenge.id, entry })),
  );
  return doc;
}
