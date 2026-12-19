import { describe, expect, it } from "vitest";
import { buildAiContext, matchNote, offlineAnswer } from "./assistant";
import type { AnswerRecord, PersonalNote, QuizAttempt } from "../types";

function attempt(topic: string, wrong: number, total = 5): QuizAttempt {
  const answers = Array.from({ length: total }, (_, i) => ({ correct: i >= wrong }) as AnswerRecord);
  return {
    id: `a-${topic}`,
    studentId: "stu",
    subjectId: "math",
    grade: 7,
    topic,
    quizKey: `7|math|${topic}`,
    score: total - wrong,
    total,
    percent: Math.round(((total - wrong) / total) * 100),
    mode: "practice",
    answers,
    date: new Date().toISOString(),
  };
}

const attempts = [attempt("Fractions & decimals", 1), attempt("Algebra basics", 4)];

describe("helper note matching", () => {
  it("matches a question that names a topic in the notes", () => {
    const result = matchNote("Why is 2/3 the same as 8/12? Equivalent fractions confuse me.", 7, "math", attempts);
    expect(result.matched).toBe(true);
    expect(result.note?.topic).toBe("Fractions & decimals");
  });

  it("matches the ratio note for a ratio question", () => {
    const result = matchNote("How do I simplify a ratio?", 7, "math", attempts);
    expect(result.matched).toBe(true);
    expect(result.note?.topic).toBe("Ratios & proportion");
  });

  it("says a specific question outside the notes is not matched", () => {
    const result = matchNote("What is the area of a triangle?", 7, "math", attempts);
    expect(result).toEqual({ note: null, matched: false });
  });

  it("answers a general request with the weakest topic", () => {
    const result = matchNote("Help me study", 7, "math", attempts);
    expect(result.matched).toBe(true);
    expect(result.note?.topic).toBe("Algebra basics");
  });
});

function personalNote(id: string, subjectId: string, title: string, body: string): PersonalNote {
  return { id, studentId: "stu", subjectId, title, body, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" };
}

const checklist = personalNote(
  "p1",
  "math",
  "My fraction checklist",
  "1. Find a common denominator.\n2. Convert both fractions.\n3. Add or subtract the top numbers only.\n4. Simplify and check with an estimate.",
);
const volcano = personalNote("p2", "math", "Volcano project ideas", "Measure the baking soda. Volcano eruptions are messy.");
const sciNote = personalNote("p3", "science", "Fractions in science", "Not about maths at all.");

describe("helper with the student's own notes", () => {
  it("answers from a personal note and names it when only that note matches", () => {
    const answer = offlineAnswer({ question: "How big was the volcano eruption?", mode: "question", grade: 7, subjectId: "math", attempts, personalNotes: [checklist, volcano] });
    expect(answer.personal?.note.title).toBe("Volcano project ideas");
    expect(answer.title).toContain("Volcano project ideas");
    expect(answer.personal?.quote).toEqual(["Volcano eruptions are messy."]);
    expect(answer.note).toBeUndefined();
    expect(answer.matched).toBe(false); // still not in the reviewed notes
  });

  it("shows both when a reviewed note and a personal note match, labelled separately", () => {
    const answer = offlineAnswer({ question: "How do I add fractions with a common denominator?", mode: "question", grade: 7, subjectId: "math", attempts, personalNotes: [checklist, volcano] });
    expect(answer.note?.topic).toBe("Fractions & decimals");
    expect(answer.matched).toBe(true);
    expect(answer.paragraphs[0]).toMatch(/^From your reviewed /);
    expect(answer.personal?.note.title).toBe("My fraction checklist");
    expect(answer.personal?.quote).toContain("1. Find a common denominator.");
  });

  it("only uses personal notes for the selected subject", () => {
    const answer = offlineAnswer({ question: "Fractions in science", mode: "question", grade: 7, subjectId: "math", attempts, personalNotes: [sciNote] });
    expect(answer.personal).toBeUndefined();
  });

  it("does not match a personal note on request words alone", () => {
    const answer = offlineAnswer({ question: "Help me study", mode: "question", grade: 7, subjectId: "math", attempts, personalNotes: [personalNote("p4", "math", "Study plan", "Study every day.")] });
    expect(answer.personal).toBeUndefined();
  });

  it("gives the same answer as before when there are no personal notes", () => {
    for (const question of ["Why is 2/3 the same as 8/12?", "What is the area of a triangle?", "Help me study"]) {
      for (const mode of ["question", "hint", "example", "flashcards"] as const) {
        const before = offlineAnswer({ question, mode, grade: 7, subjectId: "math", attempts });
        const after = offlineAnswer({ question, mode, grade: 7, subjectId: "math", attempts, personalNotes: [] });
        expect(after).toEqual(before);
        expect(before.personal).toBeUndefined();
      }
    }
    const plain = offlineAnswer({ question: "Why is 2/3 the same as 8/12?", mode: "question", grade: 7, subjectId: "math", attempts });
    expect(plain.paragraphs[0]).toMatch(/^From your “/); // today's wording, no "reviewed" label
  });

  it("still reports a question outside every note honestly", () => {
    const answer = offlineAnswer({ question: "What is the area of a triangle?", mode: "question", grade: 7, subjectId: "math", attempts, personalNotes: [checklist] });
    expect(answer.matched).toBe(false);
    expect(answer.personal).toBeUndefined();
    expect(answer.title).toBe("Not in your Grade 7 Mathematics notes");
  });

  it("never puts personal notes in the live AI context", () => {
    const context = buildAiContext({ grade: 7, subjectId: "math", attempts, question: "How do I add fractions with a common denominator?" });
    expect(context).not.toContain("checklist");
    expect(context).not.toContain("Convert both fractions");
  });
});
