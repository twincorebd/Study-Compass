import { describe, expect, it } from "vitest";
import { QUESTIONS } from "../data/curriculum";
import { markAnswer, questionType } from "./questions";
import type { Question } from "../types";

function byId(id: string): Question {
  const question = QUESTIONS.find((q) => q.id === id);
  if (!question) throw new Error(`No question ${id}`);
  return question;
}

const written = QUESTIONS.filter((q) => questionType(q) !== "mcq");

describe("model answers pass their own marking", () => {
  it.each(written.map((q) => [q.id, q] as const))("%s", (_id, question) => {
    const model = question.modelAnswer ?? question.accept?.[0];
    expect(model, "question has no model or accepted answer").toBeTruthy();
    expect(markAnswer(question, { text: model }).correct).toBe(true);
  });
});

describe("multiple choice", () => {
  const q = QUESTIONS.find((item) => questionType(item) === "mcq")!;
  it("marks the correct option right", () => {
    expect(markAnswer(q, { chosen: q.answerIndex }).correct).toBe(true);
  });
  it("marks another option wrong", () => {
    expect(markAnswer(q, { chosen: ((q.answerIndex ?? 0) + 1) % 4 }).correct).toBe(false);
  });
  it("marks no choice wrong", () => {
    expect(markAnswer(q, { chosen: null }).correct).toBe(false);
  });
});

describe("fill in the blank", () => {
  const decimal = byId("w7-mf-blank"); // Write 3/5 as a decimal
  const area = byId("w5-ma-blank"); // 5 cm by 3 cm rectangle
  const plants = byId("w5-sp-blank"); // photosynthesis

  it.each([
    [decimal, "0.6", true],
    [decimal, ".6", true],
    [decimal, "3/5", false], // marked exact: it asks for a decimal
    [decimal, "0.5", false],
    [area, "15", true],
    [area, "15 cm²", true],
    [area, "8", false],
    [plants, "photosynthesis", true],
    [plants, "photosynthsis", true],
    [plants, "respiration", false],
    [plants, "", false],
  ] as const)("%#: %s → %s", (question, text, expected) => {
    expect(markAnswer(question, { text }).correct).toBe(expected);
  });
});

describe("short answer", () => {
  const speed = byId("w7-sf-short"); // 120 km in 2 hours
  const fractions = byId("w7-mf-short"); // 2/3 + 1/6

  it.each([
    [speed, "60", true],
    [speed, "It is 60", true],
    [speed, "60 km/h", true],
    [speed, "240", false],
    [fractions, "5/6", true],
    [fractions, "3/9", false],
  ] as const)("%#: %s → %s", (question, text, expected) => {
    expect(markAnswer(question, { text }).correct).toBe(expected);
  });
});

describe("long answer", () => {
  const sam = byId("w5-mf-long"); // why 1/8 is not bigger than 1/4

  it("accepts an answer in the student's own words that covers enough key points", () => {
    const text = "Sam is wrong because the denominator tells you how many parts. With 8 pieces each piece is smaller than a quarter.";
    const result = markAnswer(sam, { text });
    expect(result.correct).toBe(true);
    expect(result.covered.length).toBeGreaterThanOrEqual(2);
  });

  it("rejects an answer that misses the key points", () => {
    expect(markAnswer(sam, { text: "Sam is wrong because I think that fractions are hard to compare sometimes." }).correct).toBe(false);
  });

  it("rejects a right idea that is too short", () => {
    expect(markAnswer(sam, { text: "More pieces, smaller pieces." }).correct).toBe(false);
  });
});
