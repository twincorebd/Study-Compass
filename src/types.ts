export type Role = "student" | "parent";
export type Grade = 5 | 7 | 10;
export type ThemeMode = "light" | "dark" | "system";
export type AccentId = "indigo" | "teal" | "amber" | "pink" | "violet";
export type FontSize = "small" | "medium" | "large";
export type Density = "standard" | "compact";
export type Priority = "low" | "medium" | "high";
export type WorkKind = "homework" | "revision" | "test";
export type QuizMode = "practice" | "pop" | "hard" | "assistant" | "global";
export type PopFrequency = "rare" | "normal" | "often";

export type BackgroundPreset =
  | "plain"
  | "aurora" | "sunset" | "ocean" | "meadow" | "glow"
  | "dots" | "grid" | "notebook" | "waves" | "confetti"
  | "mountains" | "stars" | "bokeh" | "hills"
  | "flow" | "bubbles" | "drift"
  | "northern" | "rain" | "snow" | "fireflies" | "twinkle" | "tide" | "lava";

export interface BackgroundSetting {
  kind: "preset" | "color" | "gradient" | "image";
  preset: BackgroundPreset;
  /** Custom solid colour, #rrggbb. */
  color: string;
  /** Custom gradient colours, #rrggbb, and its angle in degrees. */
  from: string;
  to: string;
  angle: number;
  /** 0–0.85: how much of the page colour is laid over the background, so text stays easy to read. */
  veil: number;
  /** Photo blur in px, 0–12. */
  blur: number;
  /** Changes whenever a new photo is saved (the photo itself is stored outside AppState). */
  imageId?: string;
}

export interface Settings {
  theme: ThemeMode;
  accent: AccentId;
  fontSize: FontSize;
  density: Density;
  landing: string;
  homeCards: Record<string, boolean>;
  notifications: {
    browser: boolean;
    tests: boolean;
    plan: boolean;
    weekly: boolean;
    updates: boolean;
  };
  popQuiz?: {
    enabled: boolean;
    frequency: PopFrequency;
    startHour: number;
    endHour: number;
  };
  hardMode?: boolean;
  dailyGoal?: number;
  background?: BackgroundSetting;
}

export interface Profile {
  id: string;
  role: Role;
  name: string;
  firstName: string;
  initials: string;
  email: string;
  tagline: string;
  grade?: Grade;
  exam?: { name: string; date: string };
  linkedStudentId?: string;
  settings: Settings;
  /** The first-visit "How to use Study Compass" card was dismissed. */
  guideSeen?: boolean;
}

export interface Subject {
  id: string;
  studentId: string;
  name: string;
  color: AccentId;
  icon: SubjectIcon;
  createdAt: string;
}

export type SubjectIcon = "calculator" | "flask" | "book" | "globe" | "palette" | "code";

export interface WorkItem {
  id: string;
  studentId: string;
  kind: WorkKind;
  title: string;
  subjectId: string;
  due: string;
  estimateMin: number;
  priority: Priority;
  done: boolean;
  completedAt?: string;
  notes?: string;
  topic?: string;
  createdBy: "student";
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  profileId: string;
  workId: string;
  leadDays: number;
  time: string;
  enabled: boolean;
  createdAt: string;
}

export interface ReminderEntry {
  id: string;
  profileId: string;
  reminderId: string;
  workId: string;
  label: string;
  fireAt: string;
  firedAt: string;
  channel: "in-app" | "browser";
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  status: "new" | "got" | "review";
  reviews: number;
  lastReviewed?: string;
}

export interface Deck {
  id: string;
  studentId: string;
  subjectId: string;
  name: string;
  cards: Flashcard[];
  updatedAt: string;
}

export interface AnswerRecord {
  questionId: string;
  topic: string;
  /** Chosen option for multiple choice; -1 for written answers or no answer. */
  chosen: number;
  correct: boolean;
  /** What the student typed, for fill-in-the-blank, short and long answers. */
  response?: string;
  /** Long answers: key points covered out of key points marked. */
  earned?: number;
  possible?: number;
}

export interface PersonalNote {
  id: string;
  studentId: string;
  subjectId: string;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuizAttempt {
  id: string;
  studentId: string;
  subjectId: string;
  grade: number;
  topic: string;
  quizKey: string;
  score: number;
  total: number;
  percent: number;
  mode: QuizMode;
  answers: AnswerRecord[];
  date: string;
}

export interface Assessment {
  id: string;
  studentId: string;
  subjectId: string;
  name: string;
  weight: number;
  score: number | null;
  expected: number | null;
  due?: string;
}

export interface FocusSession {
  id: string;
  studentId: string;
  subjectId: string;
  minutes: number;
  date: string;
}

export interface ActivityEntry {
  id: string;
  studentId: string;
  type: "task" | "quiz" | "flashcard" | "focus" | "note";
  text: string;
  at: string;
}

export interface LeaderboardPeer {
  id: string;
  name: string;
  initials: string;
  passes: number;
}

export interface PointEntry {
  id: string;
  label: string;
  points: number;
  at: string;
}

export interface DailyPoints {
  id: string;
  studentId: string;
  date: string;
  points: number;
  checkIn: boolean;
  entries: PointEntry[];
}

export interface ChallengeEntry {
  id: string;
  studentId?: string;
  name: string;
  initials: string;
  score: number;
  total: number;
  seconds: number;
  at: string;
}

export interface GlobalChallenge {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  topic: string;
  grade: Grade;
  questionIds: string[];
  secondsPerQuestion: number;
  closesAt: string;
  entries: ChallengeEntry[];
}

/** Salted password hash for an account made on the sign-up page (never the password itself). */
export interface Credential {
  salt: string;
  hash: string;
  iterations: number;
}

export interface NewAccount {
  role: Role;
  name: string;
  email: string;
  grade?: Grade;
  /** Parents link to their child's existing student account by email. */
  childEmail?: string;
  credential: Credential;
  /** Hash of the one-time code that can reset a forgotten password. */
  recovery: Credential;
}

export interface AppState {
  version: number;
  activeProfileId: string | null;
  profiles: Record<string, Profile>;
  /** Password hashes keyed by profile id. Demo profiles have none and use the demo password. */
  credentials: Record<string, Credential>;
  /** Recovery-code hashes keyed by profile id, for "Forgot password?". */
  recovery: Record<string, Credential>;
  subjects: Subject[];
  work: WorkItem[];
  reminders: Reminder[];
  reminderLog: ReminderEntry[];
  decks: Deck[];
  personalNotes: PersonalNote[];
  attempts: QuizAttempt[];
  assessments: Assessment[];
  sessions: FocusSession[];
  activity: ActivityEntry[];
  peers: LeaderboardPeer[];
  challenges: GlobalChallenge[];
  pointsLog: DailyPoints[];
  monthKey: string;
  seededAt: string;
}

export type QuestionType = "mcq" | "blank" | "short" | "long";

/** One idea a written answer should mention; any phrase in `any` counts. */
export interface MarkPoint {
  label: string;
  any: string[];
}

export interface Question {
  id: string;
  subjectId: string;
  grade: Grade;
  topic: string;
  difficulty: "core" | "hard";
  /** Defaults to "mcq". */
  type?: QuestionType;
  prompt: string;
  /** Multiple choice only. */
  options?: string[];
  /** Multiple choice only, 0-based. */
  answerIndex?: number;
  /** Fill in the blank / short answer: answers that count as correct. */
  accept?: string[];
  /** Do not treat numerically equal answers (e.g. 2/4 for 1/2) as correct. */
  exact?: boolean;
  /** Short / long answer marked by key points instead of `accept`. */
  points?: MarkPoint[];
  /** Key points needed for the answer to count as correct. */
  minPoints?: number;
  /** Minimum words for a long answer. */
  minWords?: number;
  /** Shown after marking a written answer. */
  modelAnswer?: string;
  explanation: string;
  hint: string;
}

export interface Note {
  id: string;
  subjectId: string;
  grade: Grade;
  topic: string;
  title: string;
  summary: string;
  keyIdeas: string[];
  workedExample?: { prompt: string; steps: string[] };
}

export interface TopicSummary {
  subjectId: string;
  topic: string;
  attempted: number;
  correct: number;
  percent: number;
  lastAttempt?: string;
}

export interface PlanBlock {
  id: string;
  title: string;
  subjectId: string;
  minutes: number;
  reason: string;
  kind: "homework" | "revision" | "test" | "practice" | "flashcards" | "break";
  workId?: string;
  topic?: string;
}
