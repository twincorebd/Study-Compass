import type {
  AppState,
  Assessment,
  ChallengeEntry,
  DailyPoints,
  Deck,
  GlobalChallenge,
  Grade,
  LeaderboardPeer,
  PersonalNote,
  Profile,
  QuizAttempt,
  Reminder,
  Settings,
  Subject,
  WorkItem,
} from "../types";
import { isoAt, monthKey, toDayKey, uid } from "../lib/date";
import { mixTypes, questionType } from "../lib/questions";
import { questionsFor } from "../data/curriculum";

export const STATE_VERSION = 1;

const baseSettings: Settings = {
  theme: "light",
  accent: "indigo",
  fontSize: "medium",
  density: "standard",
  landing: "home",
  homeCards: {},
  notifications: { browser: false, tests: true, plan: true, weekly: true, updates: false },
};

export const DEFAULT_STUDENT_SETTINGS: Settings = {
  ...baseSettings,
  accent: "indigo",
  landing: "home",
  homeCards: { plan: true, upcoming: true, practice: true, progress: true, daily: true, leaderboard: true },
  popQuiz: { enabled: true, frequency: "normal", startHour: 16, endHour: 21 },
  hardMode: false,
  dailyGoal: 20,
};

export const DEFAULT_PARENT_SETTINGS: Settings = {
  ...baseSettings,
  accent: "violet",
  landing: "parent",
  homeCards: { weekly: true, progress: true, subjects: false, streak: false },
  notifications: { browser: false, tests: true, plan: true, weekly: true, updates: false },
};

export const DEFAULT_CARDS: Record<string, Record<string, boolean>> = {
  student: { plan: true, upcoming: true, practice: true, progress: true, daily: true, leaderboard: true },
  parent: { weekly: true, progress: true, subjects: false, streak: false },
};

export const DEFAULT_SETTINGS: Record<string, Settings> = {
  student: DEFAULT_STUDENT_SETTINGS,
  parent: DEFAULT_PARENT_SETTINGS,
};

export function settingsForRole(role: "student" | "parent"): Settings {
  const defaults = DEFAULT_SETTINGS[role];
  return {
    ...defaults,
    homeCards: { ...defaults.homeCards },
    notifications: { ...defaults.notifications },
    popQuiz: defaults.popQuiz ? { ...defaults.popQuiz } : undefined,
  };
}

function makeProfile(
  id: string,
  role: Profile["role"],
  name: string,
  firstName: string,
  initials: string,
  email: string,
  tagline: string,
  extra: Partial<Profile> = {},
): Profile {
  return {
    id,
    role,
    name,
    firstName,
    initials,
    email,
    tagline,
    settings: settingsForRole(role),
    ...extra,
  };
}

function attempt(
  id: string,
  subjectId: string,
  topic: string,
  score: number,
  total: number,
  daysAgo: number,
  mode: QuizAttempt["mode"] = "practice",
): QuizAttempt {
  // Seeded history only uses multiple-choice questions.
  const bank = questionsFor(7, subjectId, topic).filter((q) => questionType(q) === "mcq");
  const answers = Array.from({ length: total }, (_, i) => {
    const q = bank[i % bank.length];
    const correct = i < score;
    return {
      questionId: q.id,
      topic,
      chosen: correct ? q.answerIndex ?? 0 : ((q.answerIndex ?? 0) + 1) % (q.options?.length || 1),
      correct,
    };
  });
  const date = isoAt(-daysAgo, 17 + (daysAgo % 3));
  return {
    id,
    studentId: "stu-ava",
    subjectId,
    grade: 7,
    topic,
    quizKey: `7:${subjectId}:${topic}`,
    score,
    total,
    percent: Math.round((score / total) * 100),
    mode,
    answers,
    date,
  };
}

function card(front: string, back: string, status: "new" | "got" | "review" = "new") {
  return {
    id: uid("card"),
    front,
    back,
    status,
    reviews: status === "new" ? 0 : 2,
    lastReviewed: status === "new" ? undefined : isoAt(-2),
  };
}

/** Fills in settings added since a profile was saved. */
export function mergeSettings(role: "student" | "parent", saved?: Partial<Settings>): Settings {
  const base = settingsForRole(role);
  if (!saved) return base;
  return {
    ...base,
    ...saved,
    homeCards: { ...base.homeCards, ...(saved.homeCards ?? {}) },
    notifications: { ...base.notifications, ...(saved.notifications ?? {}) },
    popQuiz: { ...(base.popQuiz ?? { enabled: false, frequency: "normal", startHour: 16, endHour: 21 }), ...(saved.popQuiz ?? {}) },
  };
}

export function createSeedState(): AppState {
  // credentials start empty: the demo profiles log in with the shared demo password.
  const now = new Date();

  const subjects: Subject[] = [
    { id: "math", studentId: "stu-ava", name: "Mathematics", color: "indigo", icon: "calculator", createdAt: isoAt(-90) },
    { id: "science", studentId: "stu-ava", name: "Science", color: "teal", icon: "flask", createdAt: isoAt(-90) },
    { id: "english", studentId: "stu-ava", name: "English", color: "amber", icon: "book", createdAt: isoAt(-90) },
  ];

  const work: WorkItem[] = [
    {
      id: "w-math-test",
      studentId: "stu-ava",
      kind: "test",
      title: "Math Unit Test",
      subjectId: "math",
      due: isoAt(3, 9),
      estimateMin: 60,
      priority: "high",
      done: false,
      topic: "Fractions & decimals",
      notes: "Fractions, decimals and equivalent fractions. Bring a pencil and calculator.",
      createdBy: "student",
      createdAt: isoAt(-7),
      updatedAt: isoAt(-7),
    },
    {
      id: "w-sci-test",
      studentId: "stu-ava",
      kind: "test",
      title: "Science: Cells & Living Things",
      subjectId: "science",
      due: isoAt(9, 11),
      estimateMin: 45,
      priority: "medium",
      done: false,
      topic: "Cells",
      notes: "Cell organelles, specialised cells and microscopy.",
      createdBy: "student",
      createdAt: isoAt(-6),
      updatedAt: isoAt(-6),
    },
    {
      id: "w-eng-test",
      studentId: "stu-ava",
      kind: "test",
      title: "English Reading Test",
      subjectId: "english",
      due: isoAt(12, 9),
      estimateMin: 50,
      priority: "medium",
      done: false,
      topic: "Reading comprehension",
      notes: "Unseen fiction and non-fiction, inference and fact/opinion questions.",
      createdBy: "student",
      createdAt: isoAt(-4),
      updatedAt: isoAt(-4),
    },
    {
      id: "w-eng-hw",
      studentId: "stu-ava",
      kind: "homework",
      title: "English: Paragraph Draft",
      subjectId: "english",
      due: isoAt(2, 17),
      estimateMin: 30,
      priority: "medium",
      done: false,
      topic: "Paragraph writing",
      notes: "Write one paragraph with a topic sentence and two supporting details.",
      createdBy: "student",
      createdAt: isoAt(-3),
      updatedAt: isoAt(-3),
    },
    {
      id: "w-sci-hw",
      studentId: "stu-ava",
      kind: "homework",
      title: "Science: Worksheet 3",
      subjectId: "science",
      due: isoAt(6, 17),
      estimateMin: 25,
      priority: "medium",
      done: false,
      topic: "Cells",
      notes: "Label the animal and plant cell diagrams.",
      createdBy: "student",
      createdAt: isoAt(-2),
      updatedAt: isoAt(-2),
    },
    {
      id: "w-math-rev",
      studentId: "stu-ava",
      kind: "revision",
      title: "Math: Revise Fractions",
      subjectId: "math",
      due: isoAt(2, 15),
      estimateMin: 20,
      priority: "medium",
      done: false,
      topic: "Fractions & decimals",
      notes: "Practise equivalent fractions and decimals before the unit test.",
      createdBy: "student",
      createdAt: isoAt(-1),
      updatedAt: isoAt(-1),
    },
    {
      id: "w-sci-report",
      studentId: "stu-ava",
      kind: "homework",
      title: "Science: Investigation Report",
      subjectId: "science",
      due: isoAt(-1, 17),
      estimateMin: 40,
      priority: "high",
      done: false,
      topic: "Forces & motion",
      notes: "Write up the friction experiment: method, results and conclusion.",
      createdBy: "student",
      createdAt: isoAt(-8),
      updatedAt: isoAt(-8),
    },
    {
      id: "w-eng-read",
      studentId: "stu-ava",
      kind: "revision",
      title: "Read English notes",
      subjectId: "english",
      due: isoAt(4, 18),
      estimateMin: 15,
      priority: "low",
      done: false,
      topic: "Grammar & punctuation",
      createdBy: "student",
      createdAt: isoAt(-1),
      updatedAt: isoAt(-1),
    },
    {
      id: "w-math-practice",
      studentId: "stu-ava",
      kind: "revision",
      title: "Math: Fractions practice",
      subjectId: "math",
      due: isoAt(-1, 16),
      estimateMin: 20,
      priority: "medium",
      done: true,
      completedAt: isoAt(-1, 17),
      topic: "Fractions & decimals",
      createdBy: "student",
      createdAt: isoAt(-4),
      updatedAt: isoAt(-1),
    },
    {
      id: "w-sci-notes",
      studentId: "stu-ava",
      kind: "revision",
      title: "Review cell notes",
      subjectId: "science",
      due: isoAt(-2, 18),
      estimateMin: 15,
      priority: "low",
      done: true,
      completedAt: isoAt(-2, 18),
      topic: "Cells",
      createdBy: "student",
      createdAt: isoAt(-5),
      updatedAt: isoAt(-2),
    },
    {
      id: "w-eng-vocab",
      studentId: "stu-ava",
      kind: "homework",
      title: "English: Vocabulary sheet",
      subjectId: "english",
      due: isoAt(-3, 17),
      estimateMin: 20,
      priority: "low",
      done: true,
      completedAt: isoAt(-3, 16),
      createdBy: "student",
      createdAt: isoAt(-6),
      updatedAt: isoAt(-3),
    },
  ];

  const reminders: Reminder[] = [
    {
      id: "rem-math-1",
      profileId: "stu-ava",
      workId: "w-math-test",
      leadDays: 1,
      time: "18:00",
      enabled: true,
      createdAt: isoAt(-5),
    },
    {
      id: "rem-math-2",
      profileId: "stu-ava",
      workId: "w-math-test",
      leadDays: 3,
      time: "08:00",
      enabled: true,
      createdAt: isoAt(-5),
    },
    {
      id: "rem-sci-1",
      profileId: "stu-ava",
      workId: "w-sci-test",
      leadDays: 2,
      time: "18:30",
      enabled: true,
      createdAt: isoAt(-4),
    },
  ];

  const decks: Deck[] = [
    {
      id: "deck-math-frac",
      studentId: "stu-ava",
      subjectId: "math",
      name: "Fractions & decimals",
      updatedAt: isoAt(-1),
      cards: [
        card("What is an equivalent fraction?", "Fractions that look different but show the same amount, e.g. 1/2 = 2/4.", "got"),
        card("What is 3/4 as a decimal?", "0.75", "review"),
        card("How do you add 1/3 and 1/4?", "Use a common denominator of 12: 4/12 + 3/12 = 7/12."),
        card("Which is bigger: 2/5 or 3/8?", "2/5 = 0.4 and 3/8 = 0.375, so 2/5 is bigger."),
        card("What is 0.6 as a fraction?", "6/10, which simplifies to 3/5."),
        card("What is 25% as a fraction?", "25/100 = 1/4"),
      ],
    },
    {
      id: "deck-sci-cells",
      studentId: "stu-ava",
      subjectId: "science",
      name: "Cells & organelles",
      updatedAt: isoAt(-2),
      cards: [
        card("What does the nucleus do?", "Contains DNA and controls the cell's activities.", "got"),
        card("What is the job of mitochondria?", "Release energy through respiration."),
        card("Name two parts found in plant cells but not animal cells.", "Cell wall, chloroplasts and a permanent vacuole."),
        card("Why are root hair cells long and thin?", "To increase surface area for absorbing water and minerals."),
        card("What is the function of the cell membrane?", "Controls what enters and leaves the cell.", "review"),
      ],
    },
    {
      id: "deck-eng-para",
      studentId: "stu-ava",
      subjectId: "english",
      name: "Powerful paragraphs",
      updatedAt: isoAt(-3),
      cards: [
        card("What is a topic sentence?", "The first sentence that states the main idea of the paragraph.", "got"),
        card("Name three linking words.", "However, therefore, also (or firstly, finally, in addition)."),
        card("What does PEEL stand for?", "Point, Evidence, Explanation, Link."),
        card("How do you show instead of tell?", "Use sensory detail and precise verbs so the reader can picture it."),
      ],
    },
  ];

  const personalNotes: PersonalNote[] = [
    {
      id: "note-my-fractions",
      studentId: "stu-ava",
      subjectId: "math",
      title: "My fraction checklist",
      body: "1. Find a common denominator.\n2. Convert both fractions.\n3. Add or subtract the top numbers only.\n4. Simplify and check with an estimate.",
      createdAt: isoAt(-12),
      updatedAt: isoAt(-2),
    },
    {
      id: "note-my-cells",
      studentId: "stu-ava",
      subjectId: "science",
      title: "Cell memory hook",
      body: "Nucleus = the boss. Mitochondria = the power station. Membrane = the gatekeeper. Cell wall = the fence (plants only).",
      createdAt: isoAt(-9),
      updatedAt: isoAt(-3),
    },
  ];

  const attempts: QuizAttempt[] = [
    attempt("a-math-1", "math", "Fractions & decimals", 5, 6, 1),
    attempt("a-sci-1", "science", "Cells", 4, 5, 2),
    attempt("a-eng-1", "english", "Paragraph writing", 7, 8, 4),
    attempt("a-math-2", "math", "Fractions & decimals", 3, 5, 6),
    attempt("a-math-3", "math", "Ratios & proportion", 3, 5, 8),
    attempt("a-sci-2", "science", "Forces & motion", 4, 5, 10),
    attempt("a-eng-2", "english", "Grammar & punctuation", 3, 5, 12),
    attempt("a-sci-3", "science", "Cells", 2, 4, 14),
    attempt("a-math-4", "math", "Algebra basics", 4, 5, 16),
    attempt("a-eng-3", "english", "Reading comprehension", 4, 5, 18),
    attempt("a-math-5", "math", "Fractions & decimals", 2, 5, 21),
  ];

  const assessments: Assessment[] = [
    { id: "as-math-1", studentId: "stu-ava", subjectId: "math", name: "Unit Quiz – Fractions", weight: 30, score: 86, expected: null },
    { id: "as-math-2", studentId: "stu-ava", subjectId: "math", name: "Homework (Set 1)", weight: 10, score: 100, expected: null },
    { id: "as-math-3", studentId: "stu-ava", subjectId: "math", name: "Project – Real World Fractions", weight: 40, score: 82, expected: null },
    { id: "as-math-4", studentId: "stu-ava", subjectId: "math", name: "Practice Test", weight: 20, score: 78, expected: null },
    {
      id: "as-math-5",
      studentId: "stu-ava",
      subjectId: "math",
      name: "End-of-unit Test",
      weight: 20,
      score: null,
      expected: 90,
      due: isoAt(3, 9),
    },
    { id: "as-sci-1", studentId: "stu-ava", subjectId: "science", name: "Cells quiz", weight: 25, score: 76, expected: null },
    { id: "as-sci-2", studentId: "stu-ava", subjectId: "science", name: "Lab report", weight: 25, score: 80, expected: null },
    { id: "as-sci-3", studentId: "stu-ava", subjectId: "science", name: "Ecosystems test", weight: 30, score: 72, expected: null },
    {
      id: "as-sci-4",
      studentId: "stu-ava",
      subjectId: "science",
      name: "Practical skills check",
      weight: 20,
      score: null,
      expected: 85,
      due: isoAt(9, 11),
    },
    { id: "as-eng-1", studentId: "stu-ava", subjectId: "english", name: "Paragraph portfolio", weight: 40, score: 88, expected: null },
    { id: "as-eng-2", studentId: "stu-ava", subjectId: "english", name: "Reading comprehension", weight: 30, score: 84, expected: null },
    { id: "as-eng-3", studentId: "stu-ava", subjectId: "english", name: "Grammar quiz", weight: 30, score: 80, expected: null },
    {
      id: "as-eng-4",
      studentId: "stu-ava",
      subjectId: "english",
      name: "Reading test",
      weight: 25,
      score: null,
      expected: 86,
      due: isoAt(12, 9),
    },
  ];

  const sessions = [
    { day: -6, subjectId: "math", minutes: 40 },
    { day: -5, subjectId: "science", minutes: 55 },
    { day: -4, subjectId: "english", minutes: 70 },
    { day: -3, subjectId: "math", minutes: 30 },
    { day: -2, subjectId: "science", minutes: 50 },
    { day: -1, subjectId: "math", minutes: 90 },
    { day: 0, subjectId: "english", minutes: 35 },
  ].map((s) => ({
    id: uid("session"),
    studentId: "stu-ava",
    subjectId: s.subjectId,
    minutes: s.minutes,
    date: isoAt(s.day, 17, 30),
  }));

  const activity = [
    { type: "task" as const, text: "Completed: Fractions practice", day: 0 },
    { type: "quiz" as const, text: "Quiz: Fractions & decimals – 83%", day: 1 },
    { type: "flashcard" as const, text: "Reviewed 6 flashcards: Fractions & decimals", day: 2 },
    { type: "task" as const, text: "Completed: English vocabulary sheet", day: 3 },
    { type: "focus" as const, text: "Focus session: 90 minutes of revision", day: 4 },
    { type: "quiz" as const, text: "Quiz: Cells – 80%", day: 5 },
  ].map((a) => ({
    id: uid("act"),
    studentId: "stu-ava",
    type: a.type,
    text: a.text,
    at: isoAt(-a.day, 18),
  }));

  const challengePlayers = [
    ["Zara A.", "ZA"],
    ["Leo M.", "LM"],
    ["Maya C.", "MC"],
    ["Sam O.", "SO"],
    ["Noah P.", "NP"],
    ["Priya S.", "PS"],
    ["Omar F.", "OF"],
    ["Lena N.", "LN"],
    ["Kai B.", "KB"],
  ] as const;
  const challengeScores = [14, 13, 12, 11, 10, 9, 7, 6, 4];
  const challengeTimes = [372, 425, 318, 401, 436, 290, 350, 241, 205];

  /**
   * Arena rounds mix every question type: multiple choice, fill in the blank,
   * short answer and one long answer, all from the main topic plus one
   * multiple-choice question from a second topic.
   */
  function arenaQuestions(grade: Grade, subjectId: string, topic: string, extraTopic: string): string[] {
    const main = questionsFor(grade, subjectId, topic);
    const ofType = (type: string) => main.filter((q) => questionType(q) === type);
    const mcq = ofType("mcq");
    const extra = questionsFor(grade, subjectId, extraTopic).filter((q) => questionType(q) === "mcq");
    // 12 from the main topic (6 MCQ, 3 blank, 2 short, 1 long) + 3 MCQ from the second topic = 15.
    return mixTypes([
      ...mcq.slice(0, 6),
      ...ofType("blank").slice(0, 3),
      ...ofType("short").slice(0, 2),
      ...ofType("long").slice(0, 1),
      ...extra.slice(0, 3),
    ]).map((q) => q.id);
  }

  function challengeEntries(prefix: string): ChallengeEntry[] {
    return challengePlayers.map(([name, initials], index) => ({
      id: `${prefix}-${index}`,
      name,
      initials,
      score: challengeScores[index],
      total: 15,
      seconds: challengeTimes[index],
      at: isoAt(-(index % 3) - 1, 18, index),
    }));
  }

  const challenges: GlobalChallenge[] = [
    {
      id: "challenge-g7-fractions",
      title: "Fractions Face-off",
      description: "Fifteen questions on fractions, decimals and ratio: multiple choice, fill in the blank, short answers and a long answer. Same questions for everyone — best score wins.",
      subjectId: "math",
      topic: "Fractions & decimals",
      grade: 7,
      questionIds: arenaQuestions(7, "math", "Fractions & decimals", "Ratios & proportion"),
      secondsPerQuestion: 25,
      closesAt: isoAt(4, 20),
      entries: challengeEntries("challenge-g7"),
    },
    {
      id: "challenge-g5-numbers",
      title: "Number Ninjas",
      description: "Fifteen questions on fractions, multiplication and a little division, with choices, gaps to fill and answers to write. A friendly race for Grade 5.",
      subjectId: "math",
      topic: "Fractions",
      grade: 5,
      questionIds: arenaQuestions(5, "math", "Fractions", "Multiplication & division"),
      secondsPerQuestion: 30,
      closesAt: isoAt(4, 20),
      entries: challengeEntries("challenge-g5"),
    },
    {
      id: "challenge-g10-math",
      title: "Math Olympiad Sprint",
      description: "Fifteen questions on quadratics and trigonometry against the clock: multiple choice, fill in the blank, short and long answers. Same board for every student.",
      subjectId: "math",
      topic: "Quadratics",
      grade: 10,
      questionIds: arenaQuestions(10, "math", "Quadratics", "Trigonometry"),
      secondsPerQuestion: 30,
      closesAt: isoAt(4, 20),
      entries: challengeEntries("challenge-g10"),
    },
  ];

  const pointsLog: DailyPoints[] = [18, 20, 10, 30, 15, 25].map((points, index) => ({
    id: uid("points"),
    studentId: "stu-ava",
    date: toDayKey(isoAt(-(index + 1))),
    points,
    checkIn: true,
    entries: [
      {
        id: uid("point-entry"),
        label: index % 2 === 0 ? "Study session" : "Quiz and revision",
        points,
        at: isoAt(-(index + 1), 18),
      },
    ],
  }));

  const peers: LeaderboardPeer[] = [
    { id: "peer-zara", name: "Zara A.", initials: "ZA", passes: 8 },
    { id: "peer-leo", name: "Leo M.", initials: "LM", passes: 7 },
    { id: "peer-maya", name: "Maya C.", initials: "MC", passes: 6 },
    { id: "peer-sam", name: "Sam O.", initials: "SO", passes: 5 },
    { id: "peer-noah", name: "Noah P.", initials: "NP", passes: 4 },
    { id: "peer-priya", name: "Priya S.", initials: "PS", passes: 4 },
    { id: "peer-omar", name: "Omar F.", initials: "OF", passes: 3 },
    { id: "peer-lena", name: "Lena N.", initials: "LN", passes: 2 },
    { id: "peer-kai", name: "Kai B.", initials: "KB", passes: 1 },
  ];

  const profiles: Record<string, Profile> = {
    "stu-ava": makeProfile(
      "stu-ava",
      "student",
      "Ava Reyes",
      "Ava",
      "AR",
      "ava.reyes@glentech.school",
      "Grade 7 · GlenTech Academy",
      { grade: 7, exam: { name: "O Level Exams", date: isoAt(78, 9) } },
    ),
    "par-mia": makeProfile(
      "par-mia",
      "parent",
      "Mia Reyes",
      "Mia",
      "MR",
      "mia.reyes@example.com",
      "Parent of Ava · Grade 7B",
      { linkedStudentId: "stu-ava" },
    ),
  };

  return {
    version: STATE_VERSION,
    activeProfileId: null,
    credentials: {},
    recovery: {},
    profiles,
    subjects,
    work,
    reminders,
    personalNotes,
    reminderLog: [
      {
        id: uid("log"),
        profileId: "stu-ava",
        reminderId: "rem-math-1",
        workId: "w-math-test",
        label: "Math Unit Test — 1 day before",
        fireAt: isoAt(-2, 18),
        firedAt: isoAt(-2, 18),
        channel: "in-app",
      },
      {
        id: uid("log"),
        profileId: "stu-ava",
        reminderId: "rem-sci-1",
        workId: "w-sci-test",
        label: "Science: Cells & Living Things — 2 days before",
        fireAt: isoAt(-1, 18, 30),
        firedAt: isoAt(-1, 18, 30),
        channel: "in-app",
      },
    ],
    decks,
    attempts,
    assessments,
    sessions,
    activity,
    peers,
    challenges,
    pointsLog,
    monthKey: monthKey(now),
    seededAt: now.toISOString(),
  };
}
