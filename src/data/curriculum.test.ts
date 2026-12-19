import { describe, expect, it } from "vitest";
import { CURRICULUM_TOPICS, QUESTIONS } from "./curriculum";
import type { Grade } from "../types";

const topics = (Object.keys(CURRICULUM_TOPICS) as unknown as Grade[]).flatMap((grade) =>
  Object.entries(CURRICULUM_TOPICS[grade]).flatMap(([subjectId, list]) =>
    list.map((topic) => ({ grade: Number(grade) as Grade, subjectId, topic })),
  ),
);

describe("question bank shape", () => {
  it("has 27 topics and 405 questions", () => {
    expect(topics).toHaveLength(27);
    expect(QUESTIONS).toHaveLength(405);
  });

  it.each(topics)("Grade $grade $subjectId · $topic has exactly 15 questions", ({ grade, subjectId, topic }) => {
    const list = QUESTIONS.filter((q) => q.grade === grade && q.subjectId === subjectId && q.topic === topic);
    expect(list).toHaveLength(15);
  });

  it("every question belongs to a listed topic", () => {
    const known = new Set(topics.map((t) => `${t.grade}|${t.subjectId}|${t.topic}`));
    const stray = QUESTIONS.filter((q) => !known.has(`${q.grade}|${q.subjectId}|${q.topic}`)).map((q) => q.id);
    expect(stray).toEqual([]);
  });

  it("every id is unique", () => {
    const seen = new Set<string>();
    const repeats = QUESTIONS.filter((q) => (seen.has(q.id) ? true : (seen.add(q.id), false))).map((q) => q.id);
    expect(repeats).toEqual([]);
  });

  it("every multiple-choice question has four different options and a valid answerIndex", () => {
    const bad = QUESTIONS.filter((q) => (q.type ?? "mcq") === "mcq").filter((q) => {
      const options = q.options ?? [];
      const distinct = new Set(options.map((o) => o.trim()));
      const index = q.answerIndex;
      return options.length !== 4 || distinct.size !== 4 || index === undefined || !Number.isInteger(index) || index < 0 || index > 3;
    });
    expect(bad.map((q) => q.id)).toEqual([]);
  });

  it("every question has an explanation and a hint", () => {
    const bad = QUESTIONS.filter((q) => !q.explanation?.trim() || !q.hint?.trim()).map((q) => q.id);
    expect(bad).toEqual([]);
  });
});
