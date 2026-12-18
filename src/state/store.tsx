import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  AppState,
  Assessment,
  ChallengeEntry,
  DailyPoints,
  Deck,
  Flashcard,
  Grade,
  Credential,
  NewAccount,
  PersonalNote,
  Profile,
  QuizAttempt,
  Reminder,
  ReminderEntry,
  Settings,
  Subject,
  SubjectIcon,
  WorkItem,
  ActivityEntry,
} from "../types";
import { createSeedState, STATE_VERSION, settingsForRole } from "../data/seed";
import { toDayKey, uid } from "../lib/date";
import { POINT_VALUES, quizKey } from "../lib/scoring";
import { playSound, playSoundIfQuiet } from "../lib/sound";
import { removeAllBackgroundImages } from "../lib/background";

const STORAGE_KEY = "study-compass:v1";

function creditPoints(pointsLog: DailyPoints[], studentId: string, points: number, label: string): DailyPoints[] {
  if (points <= 0) return pointsLog;
  const today = toDayKey(new Date());
  const at = new Date().toISOString();
  const existing = pointsLog.find((entry) => entry.studentId === studentId && entry.date === today);
  if (existing) {
    return pointsLog.map((entry) =>
      entry.id === existing.id
        ? {
            ...entry,
            points: entry.points + points,
            entries: [...entry.entries, { id: uid("point"), label, points, at }],
          }
        : entry,
    );
  }
  return [
    ...pointsLog,
    {
      id: uid("points"),
      studentId,
      date: today,
      points,
      checkIn: false,
      entries: [{ id: uid("point"), label, points, at }],
    },
  ];
}

function mergeSettings(role: Profile["role"], saved?: Partial<Settings>): Settings {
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

/**
 * Arena question sets come from the seed. When a saved challenge has a
 * different question set (e.g. new question types were added), take the new
 * questions and restart its board, since old scores are out of a different total.
 */
function refreshChallenges(saved: AppState["challenges"] | undefined, seed: AppState["challenges"]): AppState["challenges"] {
  if (!Array.isArray(saved)) return seed;
  return seed.map((fresh) => {
    const old = saved.find((challenge) => challenge.id === fresh.id);
    if (!old) return fresh;
    const sameQuestions = old.questionIds.join("|") === fresh.questionIds.join("|");
    return {
      ...old,
      title: fresh.title,
      description: fresh.description,
      questionIds: fresh.questionIds,
      secondsPerQuestion: fresh.secondsPerQuestion,
      entries: sameQuestions ? old.entries : fresh.entries,
    };
  });
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || parsed.version !== STATE_VERSION || !parsed.profiles || !Array.isArray(parsed.work)) {
      return createSeedState();
    }
    const profiles = Object.fromEntries(
      Object.entries(parsed.profiles)
        .filter(([, profile]) => profile.role === "student" || profile.role === "parent")
        .map(([id, profile]) => [
          id,
          { ...profile, settings: mergeSettings(profile.role, profile.settings) },
        ]),
    ) as Record<string, Profile>;
    const fallbackStudent = Object.values(profiles).find((profile) => profile.role === "student")?.id ?? "stu-ava";
    const work: WorkItem[] = parsed.work.map((item) => {
      const legacy = item as WorkItem & { studentId: string | null; classId?: string; teacherId?: string };
      const migrated: WorkItem = {
        ...legacy,
        studentId: legacy.studentId ?? fallbackStudent,
        createdBy: "student",
      };
      delete (migrated as { classId?: string }).classId;
      delete (migrated as { teacherId?: string }).teacherId;
      return migrated;
    });
    const activeProfileId =
      parsed.activeProfileId && profiles[parsed.activeProfileId] ? parsed.activeProfileId : null;
    return {
      ...parsed,
      activeProfileId,
      profiles,
      work,
      personalNotes: Array.isArray(parsed.personalNotes) ? parsed.personalNotes : [],
      credentials: Object.fromEntries(
        Object.entries(parsed.credentials ?? {}).filter(([id]) => Boolean(profiles[id])),
      ),
      recovery: Object.fromEntries(
        Object.entries(parsed.recovery ?? {}).filter(([id]) => Boolean(profiles[id])),
      ),
      challenges: refreshChallenges(parsed.challenges, createSeedState().challenges),
      pointsLog: Array.isArray(parsed.pointsLog) ? parsed.pointsLog : createSeedState().pointsLog,
    };
  } catch {
    return createSeedState();
  }
}

export interface Toast {
  id: string;
  message: string;
  tone: "info" | "success" | "warn";
}

interface StoreValue {
  state: AppState;
  activeProfile: Profile | null;
  activeStudent: Profile | null;
  toasts: Toast[];
  toast: (message: string, tone?: Toast["tone"]) => void;
  dismissToast: (id: string) => void;
  signIn: (profileId: string) => void;
  signOut: () => void;
  /** Creates a student or parent profile from the sign-up page. Returns an error message on failure. */
  createAccount: (input: NewAccount) => { ok: true; profileId: string } | { ok: false; error: string };
  /** Replaces an account's password hash and/or recovery-code hash (reset, change, or a parent's reset). */
  setCredentials: (profileId: string, update: { credential?: Credential; recovery?: Credential }) => void;
  claimDailyCheckIn: () => void;
  updateProfile: (patch: Partial<Profile>) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetSettings: () => void;
  setGrade: (grade: Grade) => void;
  addSubject: (input: { name: string; icon: SubjectIcon; color: Subject["color"] }) => void;
  updateSubject: (id: string, patch: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;
  addWork: (input: Omit<WorkItem, "id" | "createdAt" | "updatedAt" | "done" | "completedAt">) => string;
  updateWork: (id: string, patch: Partial<WorkItem>) => void;
  toggleWork: (id: string, done?: boolean) => void;
  deleteWork: (id: string) => void;
  addReminder: (input: Omit<Reminder, "id" | "createdAt">) => void;
  updateReminder: (id: string, patch: Partial<Reminder>) => void;
  deleteReminder: (id: string) => void;
  logReminder: (entry: Omit<ReminderEntry, "id">) => void;
  saveAttempt: (attempt: Omit<QuizAttempt, "id" | "date" | "quizKey" | "percent">) => void;
  recordChallengeResult: (input: { challengeId: string; score: number; total: number; seconds: number }) => void;
  addDeck: (input: { subjectId: string; name: string; cards: Flashcard[] }) => string;
  updateDeck: (id: string, patch: Partial<Deck>) => void;
  deleteDeck: (id: string) => void;
  addCard: (deckId: string, card: Omit<Flashcard, "id" | "reviews" | "status">) => void;
  updateCard: (deckId: string, cardId: string, patch: Partial<Flashcard>) => void;
  deleteCard: (deckId: string, cardId: string) => void;
  reviewCard: (deckId: string, cardId: string, status: "got" | "review") => void;
  addPersonalNote: (input: { subjectId: string; title: string; body: string }) => void;
  updatePersonalNote: (id: string, patch: Partial<PersonalNote>) => void;
  deletePersonalNote: (id: string) => void;
  addAssessment: (input: Omit<Assessment, "id" | "studentId">) => void;
  updateAssessment: (id: string, patch: Partial<Assessment>) => void;
  deleteAssessment: (id: string) => void;
  addSession: (input: { subjectId: string; minutes: number }) => void;
  addActivity: (entry: Omit<ActivityEntry, "id" | "at" | "studentId">) => void;
  resetDemo: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be full or blocked; the app still works for this session.
    }
  }, [state]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const toast = useCallback((message: string, tone: Toast["tone"] = "info") => {
    playSoundIfQuiet(tone === "warn" ? "warn" : tone === "success" ? "success" : "pop");
    const id = uid("toast");
    setToasts((prev) => [...prev, { id, message, tone }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
    timers.current.push(timer);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const activeProfile = state.activeProfileId ? state.profiles[state.activeProfileId] ?? null : null;

  const activeStudent = useMemo(() => {
    if (!activeProfile) return null;
    if (activeProfile.role === "student") return activeProfile;
    if (activeProfile.role === "parent" && activeProfile.linkedStudentId) {
      return state.profiles[activeProfile.linkedStudentId] ?? null;
    }
    return null;
  }, [activeProfile, state.profiles]);

  const patchProfile = useCallback((profileId: string, updater: (profile: Profile) => Profile) => {
    setState((prev) => {
      const profile = prev.profiles[profileId];
      if (!profile) return prev;
      return { ...prev, profiles: { ...prev.profiles, [profileId]: updater(profile) } };
    });
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<Profile>) => {
      if (!activeProfile) return;
      patchProfile(activeProfile.id, (profile) => ({ ...profile, ...patch }));
    },
    [activeProfile, patchProfile],
  );

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      if (!activeProfile) return;
      if (patch.theme) {
        const dark = patch.theme === "dark" || (patch.theme === "system" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
        playSound(dark ? "themeDark" : "themeLight");
      }
      if (patch.accent) playSound("accent");
      patchProfile(activeProfile.id, (profile) => ({
        ...profile,
        settings: {
          ...profile.settings,
          ...patch,
          homeCards: { ...profile.settings.homeCards, ...(patch.homeCards ?? {}) },
          notifications: { ...profile.settings.notifications, ...(patch.notifications ?? {}) },
          popQuiz: patch.popQuiz
            ? { ...(profile.settings.popQuiz ?? { enabled: false, frequency: "normal", startHour: 16, endHour: 21 }), ...patch.popQuiz }
            : profile.settings.popQuiz,
        },
      }));
    },
    [activeProfile, patchProfile],
  );

  const resetSettings = useCallback(() => {
    if (!activeProfile) return;
    playSound("reset");
    patchProfile(activeProfile.id, (profile) => ({ ...profile, settings: settingsForRole(profile.role) }));
    toast("Settings reset to defaults", "success");
  }, [activeProfile, patchProfile, toast]);

  const signIn = useCallback((profileId: string) => {
    playSound("login");
    setState((prev) => ({ ...prev, activeProfileId: profileId }));
  }, []);

  const signOut = useCallback(() => {
    playSound("logout");
    setState((prev) => ({ ...prev, activeProfileId: null }));
  }, []);

  const createAccount = useCallback(
    (input: NewAccount): { ok: true; profileId: string } | { ok: false; error: string } => {
      const email = input.email.trim().toLowerCase();
      const name = input.name.trim().replace(/\s+/g, " ");
      const profiles = Object.values(state.profiles);
      if (profiles.some((p) => p.email.toLowerCase() === email)) {
        return { ok: false, error: "An account with that email already exists. Log in instead." };
      }
      let child: Profile | undefined;
      if (input.role === "parent") {
        const childEmail = (input.childEmail ?? "").trim().toLowerCase();
        child = profiles.find((p) => p.role === "student" && p.email.toLowerCase() === childEmail);
        if (!child) return { ok: false, error: "We couldn't find a student account with your child's email." };
      }
      const words = name.split(" ");
      const initials = (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
      const profile: Profile = {
        id: uid(input.role === "student" ? "stu" : "par"),
        role: input.role,
        name,
        firstName: words[0],
        initials,
        email,
        tagline: input.role === "student" ? `Grade ${input.grade ?? 7} · Study Compass` : `Parent of ${child!.firstName}`,
        settings: settingsForRole(input.role),
        ...(input.role === "student" ? { grade: input.grade ?? 7 } : { linkedStudentId: child!.id }),
      };
      setState((prev) => ({
        ...prev,
        profiles: { ...prev.profiles, [profile.id]: profile },
        credentials: { ...prev.credentials, [profile.id]: input.credential },
        recovery: { ...prev.recovery, [profile.id]: input.recovery },
      }));
      playSound("signup");
      return { ok: true, profileId: profile.id };
    },
    [state.profiles],
  );

  const setCredentials = useCallback(
    (profileId: string, update: { credential?: Credential; recovery?: Credential }) => {
      setState((prev) => ({
        ...prev,
        credentials: update.credential ? { ...prev.credentials, [profileId]: update.credential } : prev.credentials,
        recovery: update.recovery ? { ...prev.recovery, [profileId]: update.recovery } : prev.recovery,
      }));
    },
    [],
  );

  const claimDailyCheckIn = useCallback(() => {
    if (!activeProfile || activeProfile.role !== "student") return;
    setState((prev) => {
      const today = toDayKey(new Date());
      const existing = prev.pointsLog.find(
        (entry) => entry.studentId === activeProfile.id && entry.date === today,
      );
      if (existing?.checkIn) return prev;
      playSound("coin");
      if (existing) {
        return {
          ...prev,
          pointsLog: prev.pointsLog.map((entry) =>
            entry.id === existing.id
              ? {
                  ...entry,
                  points: entry.points + POINT_VALUES.checkIn,
                  checkIn: true,
                  entries: [
                    ...entry.entries,
                    {
                      id: uid("point"),
                      label: "Daily check-in",
                      points: POINT_VALUES.checkIn,
                      at: new Date().toISOString(),
                    },
                  ],
                }
              : entry,
          ),
        };
      }
      return {
        ...prev,
        pointsLog: [
          ...prev.pointsLog,
          {
            id: uid("points"),
            studentId: activeProfile.id,
            date: today,
            points: POINT_VALUES.checkIn,
            checkIn: true,
            entries: [
              {
                id: uid("point"),
                label: "Daily check-in",
                points: POINT_VALUES.checkIn,
                at: new Date().toISOString(),
              },
            ],
          },
        ],
      };
    });
  }, [activeProfile]);

  const setGrade = useCallback(
    (grade: Grade) => {
      if (!activeProfile) return;
      playSound("gradeChange");
      patchProfile(activeProfile.id, (profile) => ({ ...profile, grade }));
      toast(`Switched to Grade ${grade}. Your work and progress are still here.`, "success");
    },
    [activeProfile, patchProfile, toast],
  );

  /* ------------------------------- subjects -------------------------------- */
  const addSubject = useCallback(
    (input: { name: string; icon: SubjectIcon; color: Subject["color"] }) => {
      if (!activeProfile) return;
      playSound("addSubject");
      const subject: Subject = {
        id: uid("subject"),
        studentId: activeProfile.id,
        name: input.name.trim(),
        icon: input.icon,
        color: input.color,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, subjects: [...prev.subjects, subject] }));
      toast(`${subject.name} added`, "success");
    },
    [activeProfile, toast],
  );

  const updateSubject = useCallback((id: string, patch: Partial<Subject>) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((subject) => (subject.id === id ? { ...subject, ...patch } : subject)),
    }));
  }, []);

  const deleteSubject = useCallback((id: string) => {
    playSound("trash");
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((subject) => subject.id !== id),
      work: prev.work.filter((item) => item.subjectId !== id),
      assessments: prev.assessments.filter((item) => item.subjectId !== id),
      decks: prev.decks.filter((deck) => deck.subjectId !== id),
      personalNotes: prev.personalNotes.filter((note) => note.subjectId !== id),
    }));
  }, []);

  /* --------------------------------- work ---------------------------------- */
  const addWork = useCallback(
    (input: Omit<WorkItem, "id" | "createdAt" | "updatedAt" | "done" | "completedAt">) => {
      playSound("addWork");
      const id = uid("work");
      const now = new Date().toISOString();
      const item: WorkItem = { ...input, id, done: false, createdAt: now, updatedAt: now };
      setState((prev) => ({
        ...prev,
        work: [item, ...prev.work],
        activity: input.studentId
          ? [
              {
                id: uid("act"),
                studentId: input.studentId,
                type: "task",
                text: `Added: ${item.title}`,
                at: now,
              },
              ...prev.activity,
            ]
          : prev.activity,
      }));
      toast(`${item.kind === "test" ? "Test" : "Task"} added`, "success");
      return id;
    },
    [toast],
  );

  const updateWork = useCallback((id: string, patch: Partial<WorkItem>) => {
    setState((prev) => ({
      ...prev,
      work: prev.work.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item,
      ),
    }));
  }, []);

  const toggleWork = useCallback(
    (id: string, done?: boolean) => {
      if (done !== undefined) playSound(done ? "complete" : "uncomplete");
      setState((prev) => {
        const item = prev.work.find((w) => w.id === id);
        if (!item) return prev;
        const nextDone = done ?? !item.done;
        const now = new Date().toISOString();
        const work = prev.work.map((w) =>
          w.id === id ? { ...w, done: nextDone, completedAt: nextDone ? now : undefined, updatedAt: now } : w,
        );
        let sessions = prev.sessions;
        let activity = prev.activity;
        if (nextDone && item.studentId) {
          const minutes = Math.max(5, Math.min(item.estimateMin, 120));
          sessions = [
            { id: uid("session"), studentId: item.studentId, subjectId: item.subjectId, minutes, date: now },
            ...prev.sessions,
          ];
          activity = [
            {
              id: uid("act"),
              studentId: item.studentId,
              type: "task",
              text: `Completed: ${item.title}`,
              at: now,
            },
            ...prev.activity,
          ];
        }
        return {
          ...prev,
          work,
          sessions,
          activity,
          pointsLog:
            nextDone && item.studentId
              ? creditPoints(prev.pointsLog, item.studentId, POINT_VALUES.task, "Completed a task")
              : prev.pointsLog,
        };
      });
    },
    [],
  );

  const deleteWork = useCallback((id: string) => {
    playSound("trash");
    setState((prev) => ({
      ...prev,
      work: prev.work.filter((item) => item.id !== id),
      reminders: prev.reminders.filter((r) => r.workId !== id),
    }));
    toast("Task removed");
  }, [toast]);

  /* ------------------------------- reminders -------------------------------- */
  const addReminder = useCallback((input: Omit<Reminder, "id" | "createdAt">) => {
    playSound("addReminder");
    const reminder: Reminder = { ...input, id: uid("rem"), createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, reminders: [...prev.reminders, reminder] }));
    toast("Reminder scheduled", "success");
  }, [toast]);

  const updateReminder = useCallback((id: string, patch: Partial<Reminder>) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  }, []);

  const deleteReminder = useCallback((id: string) => {
    playSound("trash");
    setState((prev) => ({ ...prev, reminders: prev.reminders.filter((r) => r.id !== id) }));
  }, []);

  const logReminder = useCallback((entry: Omit<ReminderEntry, "id">) => {
    setState((prev) => {
      const exists = prev.reminderLog.some(
        (log) => log.reminderId === entry.reminderId && log.fireAt === entry.fireAt,
      );
      if (exists) return prev;
      return { ...prev, reminderLog: [{ ...entry, id: uid("log") }, ...prev.reminderLog] };
    });
  }, []);

  /* --------------------------------- quiz ----------------------------------- */
  const saveAttempt = useCallback(
    (attempt: Omit<QuizAttempt, "id" | "date" | "quizKey" | "percent">) => {
      const now = new Date().toISOString();
      const percent = Math.round((attempt.score / attempt.total) * 100);
      const full: QuizAttempt = {
        ...attempt,
        id: uid("attempt"),
        date: now,
        quizKey: quizKey(attempt.grade, attempt.subjectId, attempt.topic),
        percent,
      };
      setState((prev) => {
        const minutes = Math.max(3, Math.round(attempt.total * 1.5));
        return {
          ...prev,
          attempts: [full, ...prev.attempts],
          sessions: [
            { id: uid("session"), studentId: attempt.studentId, subjectId: attempt.subjectId, minutes, date: now },
            ...prev.sessions,
          ],
          activity: [
            {
              id: uid("act"),
              studentId: attempt.studentId,
              type: "quiz",
              text: `Quiz: ${attempt.topic} – ${percent}%`,
              at: now,
            },
            {
              id: uid("act"),
              studentId: attempt.studentId,
              type: "focus",
              text: `Practice session: ${minutes} min of ${attempt.subjectId}`,
              at: now,
            },
            ...prev.activity,
          ],
          pointsLog: creditPoints(prev.pointsLog, attempt.studentId, POINT_VALUES.quiz, "Finished a quiz"),
        };
      });
    },
    [],
  );

  const recordChallengeResult = useCallback(
    (input: { challengeId: string; score: number; total: number; seconds: number }) => {
      if (!activeProfile) return;
      const student = activeProfile;
      setState((prev) => {
        const challenges = prev.challenges.map((challenge) => {
          if (challenge.id !== input.challengeId) return challenge;
          const existing = challenge.entries.find((entry) => entry.studentId === student.id);
          const better =
            !existing ||
            input.score > existing.score ||
            (input.score === existing.score && input.seconds < existing.seconds);
          if (!better) return challenge;
          const entry: ChallengeEntry = {
            id: `entry-${challenge.id}-${student.id}`,
            studentId: student.id,
            name: student.name,
            initials: student.initials,
            score: input.score,
            total: input.total,
            seconds: input.seconds,
            at: new Date().toISOString(),
          };
          return {
            ...challenge,
            entries: [...challenge.entries.filter((item) => item.studentId !== student.id), entry],
          };
        });
        return { ...prev, challenges };
      });
    },
    [activeProfile],
  );

  /* ------------------------------- flashcards ------------------------------- */
  const addDeck = useCallback(
    (input: { subjectId: string; name: string; cards: Flashcard[] }) => {
      if (!activeProfile) return "";
      playSound("addDeck");
      const id = uid("deck");
      const deck: Deck = {
        id,
        studentId: activeProfile.id,
        subjectId: input.subjectId,
        name: input.name.trim(),
        cards: input.cards,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, decks: [deck, ...prev.decks] }));
      toast(`Deck “${deck.name}” created`, "success");
      return id;
    },
    [activeProfile, toast],
  );

  const updateDeck = useCallback((id: string, patch: Partial<Deck>) => {
    setState((prev) => ({
      ...prev,
      decks: prev.decks.map((deck) =>
        deck.id === id ? { ...deck, ...patch, updatedAt: new Date().toISOString() } : deck,
      ),
    }));
  }, []);

  const deleteDeck = useCallback((id: string) => {
    playSound("trash");
    setState((prev) => ({ ...prev, decks: prev.decks.filter((deck) => deck.id !== id) }));
    toast("Deck deleted");
  }, [toast]);

  const addCard = useCallback((deckId: string, card: Omit<Flashcard, "id" | "reviews" | "status">) => {
    playSound("addCard");
    setState((prev) => ({
      ...prev,
      decks: prev.decks.map((deck) =>
        deck.id === deckId
          ? {
              ...deck,
              cards: [...deck.cards, { ...card, id: uid("card"), reviews: 0, status: "new" as const }],
              updatedAt: new Date().toISOString(),
            }
          : deck,
      ),
    }));
  }, []);

  const updateCard = useCallback((deckId: string, cardId: string, patch: Partial<Flashcard>) => {
    setState((prev) => ({
      ...prev,
      decks: prev.decks.map((deck) =>
        deck.id === deckId
          ? {
              ...deck,
              cards: deck.cards.map((card) => (card.id === cardId ? { ...card, ...patch } : card)),
              updatedAt: new Date().toISOString(),
            }
          : deck,
      ),
    }));
  }, []);

  const deleteCard = useCallback((deckId: string, cardId: string) => {
    playSound("trash");
    setState((prev) => ({
      ...prev,
      decks: prev.decks.map((deck) =>
        deck.id === deckId ? { ...deck, cards: deck.cards.filter((card) => card.id !== cardId) } : deck,
      ),
    }));
  }, []);

  const reviewCard = useCallback((deckId: string, cardId: string, status: "got" | "review") => {
    setState((prev) => {
      const deck = prev.decks.find((item) => item.id === deckId);
      return {
        ...prev,
        decks: prev.decks.map((item) =>
          item.id === deckId
            ? {
                ...item,
                cards: item.cards.map((card) =>
                  card.id === cardId
                    ? {
                        ...card,
                        status,
                        reviews: card.reviews + 1,
                        lastReviewed: new Date().toISOString(),
                      }
                    : card,
                ),
                updatedAt: new Date().toISOString(),
              }
            : item,
        ),
        pointsLog: deck
          ? creditPoints(prev.pointsLog, deck.studentId, POINT_VALUES.flashcard, "Reviewed a flashcard")
          : prev.pointsLog,
      };
    });
  }, []);

  /* --------------------------------- grades --------------------------------- */
  const addAssessment = useCallback((input: Omit<Assessment, "id" | "studentId">) => {
    if (!activeProfile) return;
    playSound("addAssessment");
    const assessment: Assessment = { ...input, id: uid("as"), studentId: activeProfile.id };
    setState((prev) => ({ ...prev, assessments: [...prev.assessments, assessment] }));
    toast("Assessment added", "success");
  }, [activeProfile, toast]);

  const updateAssessment = useCallback((id: string, patch: Partial<Assessment>) => {
    setState((prev) => ({
      ...prev,
      assessments: prev.assessments.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }, []);

  const deleteAssessment = useCallback((id: string) => {
    playSound("trash");
    setState((prev) => ({ ...prev, assessments: prev.assessments.filter((item) => item.id !== id) }));
  }, []);

  /* ----------------------------- personal notes ----------------------------- */
  const addPersonalNote = useCallback((input: { subjectId: string; title: string; body: string }) => {
    if (!activeProfile) return;
    playSound("addNote");
    const now = new Date().toISOString();
    const note: PersonalNote = {
      id: uid("note"),
      studentId: activeProfile.id,
      subjectId: input.subjectId,
      title: input.title.trim(),
      body: input.body.trim(),
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      personalNotes: [note, ...prev.personalNotes],
      activity: [
        { id: uid("act"), studentId: activeProfile.id, type: "note", text: `Added a note: ${note.title}`, at: now },
        ...prev.activity,
      ],
      pointsLog: creditPoints(prev.pointsLog, activeProfile.id, POINT_VALUES.note, "Added a note"),
    }));
    toast("Note saved", "success");
  }, [activeProfile, toast]);

  const updatePersonalNote = useCallback((id: string, patch: Partial<PersonalNote>) => {
    setState((prev) => ({
      ...prev,
      personalNotes: prev.personalNotes.map((note) =>
        note.id === id ? { ...note, ...patch, updatedAt: new Date().toISOString() } : note,
      ),
    }));
  }, []);

  const deletePersonalNote = useCallback((id: string) => {
    playSound("trash");
    setState((prev) => ({ ...prev, personalNotes: prev.personalNotes.filter((note) => note.id !== id) }));
    toast("Note deleted");
  }, [toast]);

  /* -------------------------------- sessions -------------------------------- */
  const addSession = useCallback(
    (input: { subjectId: string; minutes: number }) => {
      if (!activeProfile) return;
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        sessions: [
          { id: uid("session"), studentId: activeProfile.id, subjectId: input.subjectId, minutes: input.minutes, date: now },
          ...prev.sessions,
        ],
        activity: [
          {
            id: uid("act"),
            studentId: activeProfile.id,
            type: "focus",
            text: `Focus session: ${input.minutes} min`,
            at: now,
          },
          ...prev.activity,
        ],
        pointsLog: creditPoints(prev.pointsLog, activeProfile.id, POINT_VALUES.focus, "Focus session"),
      }));
      playSound("chime");
      toast(`Focus session saved · ${input.minutes} min`, "success");
    },
    [activeProfile, toast],
  );

  const addActivity = useCallback(
    (entry: Omit<ActivityEntry, "id" | "at" | "studentId">) => {
      if (!activeProfile) return;
      setState((prev) => ({
        ...prev,
        activity: [
          { ...entry, id: uid("act"), studentId: activeProfile.id, at: new Date().toISOString() },
          ...prev.activity,
        ],
      }));
    },
    [activeProfile],
  );

  const resetDemo = useCallback(() => {
    playSound("rewind");
    removeAllBackgroundImages();
    const fresh = createSeedState();
    setState(fresh);
    toast("Demo data reset", "success");
  }, [toast]);

  const value: StoreValue = {
    state,
    activeProfile,
    activeStudent,
    toasts,
    toast,
    dismissToast,
    signIn,
    signOut,
    claimDailyCheckIn,
    updateProfile,
    updateSettings,
    resetSettings,
    setGrade,
    addSubject,
    updateSubject,
    deleteSubject,
    addWork,
    updateWork,
    toggleWork,
    deleteWork,
    addReminder,
    updateReminder,
    deleteReminder,
    logReminder,
    saveAttempt,
    recordChallengeResult,
    addDeck,
    updateDeck,
    deleteDeck,
    addCard,
    updateCard,
    deleteCard,
    reviewCard,
    addPersonalNote,
    updatePersonalNote,
    deletePersonalNote,
    addAssessment,
    updateAssessment,
    deleteAssessment,
    addSession,
    addActivity,
    resetDemo,
    createAccount,
    setCredentials,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export function useActiveStudentSettings(): Settings | null {
  const { activeProfile, state } = useStore();
  if (!activeProfile) return null;
  if (activeProfile.role === "student") return activeProfile.settings;
  if (activeProfile.role === "parent" && activeProfile.linkedStudentId) {
    return state.profiles[activeProfile.linkedStudentId]?.settings ?? null;
  }
  return null;
}
