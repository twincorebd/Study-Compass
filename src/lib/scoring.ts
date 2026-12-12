import type {
  AnswerRecord,
  AppState,
  DailyPoints,
  LeaderboardPeer,
  Profile,
  QuizAttempt,
  Subject,
  WorkItem,
} from "../types";
import { addDays, daysUntil, isOverdue, isThisWeek, lastNDays, monthKey, toDayKey } from "./date";

export const PASS_MARK = 70;

export const POINT_VALUES = {
  checkIn: 5,
  task: 10,
  quiz: 10,
  flashcard: 1,
  focus: 5,
  note: 5,
} as const;

export function quizKey(grade: number, subjectId: string, topic: string): string {
  return `${grade}:${subjectId}:${topic}`;
}

export function isPass(attempt: QuizAttempt): boolean {
  return attempt.percent >= PASS_MARK;
}

export function passedQuizKeys(attempts: QuizAttempt[]): Set<string> {
  return new Set(attempts.filter(isPass).map((a) => a.quizKey));
}

export function monthAttempts(attempts: QuizAttempt[], month = monthKey()): QuizAttempt[] {
  return attempts.filter((a) => monthKey(a.date) === month);
}

export interface LeaderboardRow {
  id: string;
  name: string;
  initials: string;
  passes: number;
  isMe: boolean;
  rank: number;
}

export function buildLeaderboard(student: Profile, attempts: QuizAttempt[], peers: LeaderboardPeer[]): LeaderboardRow[] {
  const mine = passedQuizKeys(monthAttempts(attempts.filter((a) => a.studentId === student.id))).size;
  const rows = [
    ...peers.map((p) => ({ id: p.id, name: p.name, initials: p.initials, passes: p.passes, isMe: false })),
    { id: student.id, name: `${student.firstName} (you)`, initials: student.initials, passes: mine, isMe: true },
  ]
    .sort((a, b) => b.passes - a.passes || a.name.localeCompare(b.name))
    .map((row, index) => ({ ...row, rank: index + 1 }));
  return rows;
}

export function weightedGrade(assessments: { weight: number; score: number | null; expected: number | null }[]): {
  current: number | null;
  projected: number | null;
  gradedWeight: number;
  totalWeight: number;
} {
  const graded = assessments.filter((a) => a.score !== null);
  const gradedWeight = graded.reduce((sum, a) => sum + a.weight, 0);
  const earned = graded.reduce((sum, a) => sum + (a.score ?? 0) * a.weight, 0);
  const current = gradedWeight ? earned / gradedWeight : null;

  const upcoming = assessments.find((a) => a.score === null && a.expected !== null);
  const projected = upcoming && upcoming.expected !== null
    ? (earned + upcoming.expected * upcoming.weight) / (gradedWeight + upcoming.weight)
    : current;

  return {
    current: current === null ? null : Math.round(current * 10) / 10,
    projected: projected === null ? null : Math.round(projected * 10) / 10,
    gradedWeight,
    totalWeight: assessments.reduce((sum, a) => sum + a.weight, 0),
  };
}

export interface TopicStat {
  subjectId: string;
  topic: string;
  grade: number;
  attempted: number;
  correct: number;
  percent: number;
  lastAttempt: string;
  wrong: number;
}

export function topicStats(attempts: QuizAttempt[]): TopicStat[] {
  const map = new Map<string, TopicStat>();
  for (const attempt of attempts) {
    const key = `${attempt.grade}:${attempt.subjectId}:${attempt.topic}`;
    const entry =
      map.get(key) ??
      {
        subjectId: attempt.subjectId,
        topic: attempt.topic,
        grade: attempt.grade,
        attempted: 0,
        correct: 0,
        percent: 0,
        lastAttempt: attempt.date,
        wrong: 0,
      };
    entry.attempted += attempt.total;
    entry.correct += attempt.score;
    entry.percent = Math.round((entry.correct / entry.attempted) * 100);
    entry.wrong = entry.attempted - entry.correct;
    if (new Date(attempt.date) > new Date(entry.lastAttempt)) entry.lastAttempt = attempt.date;
    map.set(key, entry);
  }
  return [...map.values()].sort((a, b) => a.percent - b.percent);
}

/** Most-missed topics first, only topics with at least one wrong answer. */
export function weakTopics(attempts: QuizAttempt[], limit = 4): TopicStat[] {
  return topicStats(attempts)
    .filter((t) => t.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || a.percent - b.percent)
    .slice(0, limit);
}

export function recentWrongAnswers(attempts: QuizAttempt[], limit = 8): AnswerRecord[] {
  return attempts
    .slice()
    .sort((a, b) => +new Date(b.date) - +new Date(a.date))
    .flatMap((a) => a.answers.filter((answer) => !answer.correct))
    .slice(0, limit);
}

export function subjectAccuracy(attempts: QuizAttempt[], subjectId: string): number | null {
  const relevant = attempts.filter((a) => a.subjectId === subjectId);
  if (!relevant.length) return null;
  const total = relevant.reduce((sum, a) => sum + a.total, 0);
  const score = relevant.reduce((sum, a) => sum + a.score, 0);
  return total ? Math.round((score / total) * 100) : null;
}

export function subjectStats(subjects: Subject[], work: WorkItem[], attempts: QuizAttempt[]) {
  return subjects.map((subject) => {
    const subjectWork = work.filter((w) => w.subjectId === subject.id);
    const completed = subjectWork.filter((w) => w.done).length;
    const next = subjectWork
      .filter((w) => !w.done)
      .sort((a, b) => +new Date(a.due) - +new Date(b.due))[0];
    return {
      subject,
      total: subjectWork.length,
      completed,
      completion: subjectWork.length ? Math.round((completed / subjectWork.length) * 100) : 0,
      average: subjectAccuracy(attempts, subject.id),
      next,
      open: subjectWork.filter((w) => !w.done).length,
    };
  });
}

export function workBuckets(work: WorkItem[], studentId: string) {
  const mine = work.filter((w) => w.studentId === studentId && w.kind !== "test");
  const tests = work.filter((w) => w.studentId === studentId && w.kind === "test");
  return {
    homework: mine.filter((w) => w.kind === "homework"),
    revision: mine.filter((w) => w.kind === "revision"),
    tests,
    all: [...mine, ...tests],
  };
}

export function studentWork(work: WorkItem[], studentId: string): WorkItem[] {
  return work.filter((w) => w.studentId === studentId);
}

export interface DailyMinutes {
  date: Date;
  minutes: number;
  bySubject: Record<string, number>;
}

export function weeklyMinutes(state: AppState, studentId: string): DailyMinutes[] {
  const result: DailyMinutes[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = toDayKey(d);
    const sessions = state.sessions.filter((s) => s.studentId === studentId && toDayKey(s.date) === key);
    const bySubject: Record<string, number> = {};
    for (const s of sessions) bySubject[s.subjectId] = (bySubject[s.subjectId] ?? 0) + s.minutes;
    result.push({ date: d, minutes: sessions.reduce((sum, s) => sum + s.minutes, 0), bySubject });
  }
  return result;
}

export function minutesInRange(state: AppState, studentId: string, fromDay: number, toDay: number): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const from = new Date(today);
  from.setDate(from.getDate() + fromDay);
  const to = new Date(today);
  to.setDate(to.getDate() + toDay);
  return state.sessions
    .filter((s) => {
      if (s.studentId !== studentId) return false;
      const d = new Date(s.date);
      return d >= from && d <= to;
    })
    .reduce((sum, s) => sum + s.minutes, 0);
}

export function weekCompletion(work: WorkItem[]): { completed: number; total: number } {
  const relevant = work.filter((w) => isThisWeek(w.due) || (w.completedAt && isThisWeek(w.completedAt)));
  return {
    completed: relevant.filter((w) => w.done).length,
    total: relevant.length,
  };
}

export function todayPointLog(pointsLog: DailyPoints[], studentId: string): DailyPoints | undefined {
  const today = toDayKey(new Date());
  return pointsLog.find((entry) => entry.studentId === studentId && entry.date === today);
}

export function todayPointTotal(pointsLog: DailyPoints[], studentId: string): number {
  return todayPointLog(pointsLog, studentId)?.points ?? 0;
}

export function pointStreak(pointsLog: DailyPoints[], studentId: string): number {
  const dates = new Set(
    pointsLog.filter((entry) => entry.studentId === studentId && entry.points > 0).map((entry) => entry.date),
  );
  let cursor = new Date();
  if (!dates.has(toDayKey(cursor))) cursor = addDays(cursor, -1);
  let streak = 0;
  while (dates.has(toDayKey(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function bestPointStreak(pointsLog: DailyPoints[], studentId: string): number {
  const dates = [...new Set(
    pointsLog.filter((entry) => entry.studentId === studentId && entry.points > 0).map((entry) => entry.date),
  )].sort();
  let best = 0;
  let current = 0;
  let previous: Date | null = null;
  for (const date of dates) {
    const day = new Date(`${date}T00:00:00`);
    if (previous && day.getTime() - previous.getTime() === 86_400_000) current++;
    else current = 1;
    best = Math.max(best, current);
    previous = day;
  }
  return best;
}

export function pointWeek(pointsLog: DailyPoints[], studentId: string): { date: Date; points: number }[] {
  return lastNDays(7).map((date) => {
    const key = toDayKey(date);
    const entry = pointsLog.find((item) => item.studentId === studentId && item.date === key);
    return { date, points: entry?.points ?? 0 };
  });
}

export function upcomingTests(work: WorkItem[], studentId: string, limit = 3): WorkItem[] {
  return studentWork(work, studentId)
    .filter((w) => w.kind === "test" && !w.done && daysUntil(w.due) >= -1)
    .sort((a, b) => +new Date(a.due) - +new Date(b.due))
    .slice(0, limit);
}

export function overdueWork(work: WorkItem[], studentId: string): WorkItem[] {
  return studentWork(work, studentId).filter((w) => !w.done && isOverdue(w.due));
}


