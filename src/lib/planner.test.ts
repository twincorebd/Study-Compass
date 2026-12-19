import { describe, expect, it } from "vitest";
import { buildStudyPlan, planTotal, type PlanInput } from "./planner";
import type { Subject, WorkItem } from "../types";
import type { TopicStat } from "./scoring";

function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(18, 0, 0, 0);
  return d.toISOString();
}

function work(id: string, overrides: Partial<WorkItem>): WorkItem {
  return {
    id,
    studentId: "stu",
    kind: "homework",
    title: id,
    subjectId: "math",
    due: daysFromNow(3),
    estimateMin: 20,
    priority: "medium",
    done: false,
    createdBy: "student",
    createdAt: daysFromNow(-5),
    updatedAt: daysFromNow(-5),
    ...overrides,
  };
}

const subjects: Subject[] = [{ id: "math", name: "Mathematics" } as Subject];

function plan(items: WorkItem[], extra: Partial<PlanInput> = {}) {
  return buildStudyPlan({ minutes: 120, work: items, subjects, weak: [], decks: [], studentId: "stu", grade: 7, ...extra });
}

const weak: TopicStat[] = [
  { subjectId: "math", topic: "Ratios & proportion", grade: 7, attempted: 6, correct: 2, percent: 33, wrong: 4, lastAttempt: daysFromNow(-1) },
];

describe("study planner", () => {
  it("puts overdue work before work due later", () => {
    const blocks = plan([work("later", { due: daysFromNow(5) }), work("overdue", { due: daysFromNow(-2) })]);
    expect(blocks[0].workId).toBe("overdue");
    expect(blocks.findIndex((b) => b.workId === "later")).toBeGreaterThan(0);
  });

  it("ranks a test above homework due the same day", () => {
    const due = daysFromNow(2);
    const blocks = plan([
      work("homework", { kind: "homework", due, priority: "medium" }),
      work("test", { kind: "test", due, priority: "medium" }),
    ]);
    expect(blocks[0].workId).toBe("test");
  });

  it("never plans more than the minutes available", () => {
    const items = Array.from({ length: 8 }, (_, i) => work(`w${i}`, { due: daysFromNow(i - 2), estimateMin: 25 }));
    for (const minutes of [5, 15, 30, 45, 60, 90]) {
      const blocks = plan(items, { minutes, weak, decks: [] });
      expect(planTotal(blocks), `${minutes} minutes`).toBeLessThanOrEqual(minutes);
    }
  });

  it("keeps every Grade 5 block at 10 minutes or less", () => {
    const items = [work("long-test", { kind: "test", estimateMin: 60 }), work("hw", { estimateMin: 40 })];
    const blocks = plan(items, { grade: 5, maxBlockMinutes: 10, minutes: 90, weak });
    expect(blocks.length).toBeGreaterThan(0);
    for (const block of blocks) expect(block.minutes).toBeLessThanOrEqual(10);
  });

  it("gives every block a reason", () => {
    const blocks = plan([work("a", { due: daysFromNow(-1) }), work("b", { kind: "test" }), work("c", { due: daysFromNow(10) })], { weak, minutes: 120 });
    expect(blocks.length).toBeGreaterThan(2);
    for (const block of blocks) expect(block.reason.trim()).not.toBe("");
  });

  it("ignores finished work and other students' work", () => {
    const blocks = plan([work("done", { done: true }), work("other", { studentId: "someone-else" })]);
    expect(blocks.some((b) => b.workId === "done" || b.workId === "other")).toBe(false);
  });
});
