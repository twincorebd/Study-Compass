import type { Deck, PlanBlock, Subject, WorkItem } from "../types";
import { clamp, daysUntil, isOverdue, uid } from "./date";
import type { TopicStat } from "./scoring";

export interface PlanInput {
  minutes: number;
  subjectId?: string | null;
  work: WorkItem[];
  subjects: Subject[];
  weak: TopicStat[];
  decks: Deck[];
  studentId: string;
  grade: number;
  /** Grade 5 uses shorter, simpler blocks. */
  maxBlockMinutes?: number;
}

function subjectName(subjects: Subject[], id: string): string {
  return subjects.find((s) => s.id === id)?.name ?? "Study";
}

/**
 * Rule-based planner. It ranks unfinished work by urgency + effort + weakness,
 * then fits short blocks into the available minutes. No API needed.
 */
export function buildStudyPlan(input: PlanInput): PlanBlock[] {
  const { minutes, subjectId, work, subjects, weak, decks, studentId } = input;
  if (minutes <= 0) return [];
  const maxBlock = input.maxBlockMinutes ?? 25;

  const open = work.filter((w) => !w.done && (w.studentId === studentId || w.studentId === null));
  const focusOpen = subjectId ? open.filter((w) => w.subjectId === subjectId) : open;
  const focusWeak = weak.filter((t) => !subjectId || t.subjectId === subjectId);
  const focusDecks = subjectId ? decks.filter((d) => d.subjectId === subjectId) : decks;

  interface Candidate {
    score: number;
    block: PlanBlock;
  }

  const candidates: Candidate[] = [];

  for (const item of focusOpen) {
    const until = daysUntil(item.due);
    let score = 0;
    let reason = "";
    if (isOverdue(item.due)) {
      score += 80;
      reason = "This is overdue — clearing it first gives you a clean slate.";
    } else if (until === 0) {
      score += 65;
      reason = "Due today, so it is the first thing to finish.";
    } else if (until <= 2) {
      score += 50;
      reason = `Due in ${until} day${until === 1 ? "" : "s"} — start now while there is time.`;
    } else if (until <= 7) {
      score += 30;
      reason = `Due ${until} days from now — a short block keeps it manageable.`;
    } else {
      score += 10;
      reason = "Due later, but getting ahead now frees up test week.";
    }
    if (item.kind === "test") {
      score += 30;
      reason = `Test coming up in ${Math.max(until, 0)} days — revise while it is fresh.`;
    }
    if (item.priority === "high") score += 15;
    else if (item.priority === "medium") score += 7;
    if (item.topic && focusWeak.some((w) => w.topic === item.topic)) {
      score += 12;
      reason += " It also targets a topic you have been missing.";
    }

    const duration = clamp(
      Math.round(item.estimateMin / 5) * 5,
      Math.min(10, maxBlock),
      item.kind === "test" ? Math.min(maxBlock, 25) : Math.min(maxBlock, 20),
    );
    candidates.push({
      score,
      block: {
        id: uid("block"),
        title: item.title,
        subjectId: item.subjectId,
        minutes: duration,
        reason,
        kind: item.kind,
        workId: item.id,
        topic: item.topic,
      },
    });
  }

  focusWeak.slice(0, 3).forEach((topic, index) => {
    const alreadyCovered = focusOpen.some((w) => w.topic === topic.topic);
    if (alreadyCovered) return;
    candidates.push({
      score: 44 - index * 6 + Math.min(topic.wrong, 5),
      block: {
        id: uid("block"),
        title: `Practise: ${topic.topic}`,
        subjectId: topic.subjectId,
        minutes: Math.min(maxBlock, index === 0 ? 15 : 10),
        reason: `You have missed ${topic.wrong} of ${topic.attempted} questions on ${topic.topic.toLowerCase()} — a short practice fixes the pattern.`,
        kind: "practice",
        topic: topic.topic,
      },
    });
  });

  const reviewDeck = focusDecks
    .map((deck) => ({ deck, count: deck.cards.filter((c) => c.status === "review").length }))
    .sort((a, b) => b.count - a.count)[0];
  if (reviewDeck && reviewDeck.count > 0) {
    candidates.push({
      score: 38,
      block: {
        id: uid("block"),
        title: `Flashcards: ${reviewDeck.deck.name}`,
        subjectId: reviewDeck.deck.subjectId,
        minutes: 10,
        reason: `${reviewDeck.count} card${reviewDeck.count === 1 ? " is" : "s are"} marked “Review again” — clearing them now stops them piling up.`,
        kind: "flashcards",
      },
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  const plan: PlanBlock[] = [];
  let remaining = minutes;
  const usedTopics = new Set<string>();

  for (const candidate of candidates) {
    if (remaining < 5) break;
    const block = candidate.block;
    if (block.topic && usedTopics.has(block.topic) && block.kind === "practice") continue;
    const duration = Math.min(block.minutes, Math.floor(remaining / 5) * 5);
    if (duration < 5) continue;
    plan.push({ ...block, minutes: duration });
    remaining -= duration;
    if (block.topic) usedTopics.add(block.topic);
  }

  if (remaining >= 10 && plan.length > 0) {
    const pick = input.subjects.find((s) => s.id === (subjectId ?? plan[0].subjectId));
    plan.push({
      id: uid("block"),
      title: `Quick recap: ${pick?.name ?? "your notes"}`,
      subjectId: pick?.id ?? "math",
      minutes: Math.min(remaining, 15, maxBlock),
      reason: "Spare minutes at the end are perfect for a low-pressure recap.",
      kind: "practice",
    });
    remaining -= Math.min(remaining, 15, maxBlock);
  }

  if (plan.length === 0) {
    plan.push({
      id: uid("block"),
      title: "Flashcard warm-up",
      subjectId: subjectId ?? subjects[0]?.id ?? "math",
      minutes: Math.max(5, Math.min(minutes, 10)),
      reason: "Nothing is due right now, so keep the habit with a quick recall warm-up.",
      kind: "flashcards",
    });
  }

  return plan;
}

export function planTotal(plan: PlanBlock[]): number {
  return plan.reduce((sum, block) => sum + block.minutes, 0);
}

export function planReasonSummary(plan: PlanBlock[]): string {
  if (!plan.length) return "Add a few minutes and I will build a plan.";
  const subjects = new Set(plan.map((b) => subjectName([], b.subjectId)));
  return `${plan.length} focused block${plan.length === 1 ? "" : "s"} across ${subjects.size || 1} subject${subjects.size === 1 ? "" : "s"}. Deadlines and weak topics come first.`;
}
