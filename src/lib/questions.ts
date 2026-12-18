import type { AnswerRecord, MarkPoint, Question, QuestionType } from "../types";

/**
 * Marking for every question type. Everything is rule-based so the team can
 * explain exactly why an answer was marked right or wrong:
 *
 * - mcq:   the chosen option must be the correct one.
 * - blank: the typed word/number must match an accepted answer. Numbers are
 *          compared by value (0.6 = .6 = 3/5) unless the question is `exact`,
 *          and small spelling slips in longer words are forgiven.
 * - short: an accepted answer must appear in what was typed, or enough key
 *          points must be mentioned.
 * - long:  the answer must be long enough and mention enough key points.
 */

export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  mcq: "Multiple choice",
  blank: "Fill in the blank",
  short: "Short answer",
  long: "Long answer",
};

const TYPE_ORDER: QuestionType[] = ["mcq", "blank", "short", "long"];

/**
 * Mixes question types (multiple choice, fill in the blank, short, long) so
 * each type is spread evenly through the quiz instead of bunching up, while
 * keeping each type's own order. With 8 MCQ, 3 blank, 3 short and 1 long the
 * long answer lands near the middle and MCQs sit between the written ones.
 */
export function mixTypes(list: Question[]): Question[] {
  const keyed = TYPE_ORDER.flatMap((type, typeIndex) => {
    const group = list.filter((q) => questionType(q) === type);
    return group.map((q, i) => ({ q, key: (i + 0.5) / group.length, typeIndex }));
  });
  keyed.sort((a, b) => a.key - b.key || a.typeIndex - b.typeIndex);
  return keyed.map((item) => item.q);
}

export function questionType(question: Question): QuestionType {
  return question.type ?? "mcq";
}

export function isWritten(question: Question): boolean {
  return questionType(question) !== "mcq";
}

/** Long answers need time to write, so timers scale with the question type. */
export function secondsFor(question: Question, base: number): number {
  const type = questionType(question);
  if (type === "blank") return Math.round(base * 1.2);
  if (type === "short") return Math.round(base * 1.6);
  if (type === "long") return Math.max(60, base * 4);
  return base;
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[−–—]/g, "-")
    .replace(/×/g, "x")
    .replace(/[²]/g, "2")
    .replace(/[^a-z0-9'/.,:+=±()\s-]/g, " ")
    .replace(/(^|\s)[.,:]+(?!\d)|[.,:]+(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function compact(text: string): string {
  return normalize(text).replace(/\b(x|y|a|the answer is|answer)\s*=\s*/g, "").replace(/\s+/g, "");
}

/** Reads "0.6", ".6", "-3", "3/5" or "2 1/2"; ignores trailing units like "cm". */
export function leadingNumber(text: string): number | null {
  const value = normalize(text);
  const mixed = value.match(/^(-?\d+)\s+(\d+)\/(\d+)\b/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const frac = Number(mixed[2]) / Number(mixed[3]);
    return whole < 0 ? whole - frac : whole + frac;
  }
  const fraction = value.match(/^(-?\d+)\/(\d+)\b/);
  if (fraction && Number(fraction[2]) !== 0) return Number(fraction[1]) / Number(fraction[2]);
  const decimal = value.match(/^-?(\d+\.?\d*|\.\d+)(?![\d/])/);
  if (decimal) return Number(decimal[0]);
  return null;
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = temp;
    }
  }
  return dp[b.length];
}

function closeSpelling(response: string, target: string): boolean {
  if (/\d/.test(target) || target.length < 5) return false;
  const allowed = target.length >= 9 ? 2 : 1;
  return editDistance(response, target) <= allowed;
}

/** "6", "0.75", "3/4", "15 cm2", "60 km/h": a number with at most a unit after it. */
function isNumericAnswer(text: string): boolean {
  return /^-?(\d+(\.\d+)?|\.\d+|\d+\/\d+)(\s*[a-z%/]+\d?)?$/.test(normalize(text));
}

function sameNumber(response: string, accepted: string): boolean {
  if (!isNumericAnswer(accepted)) return false;
  const a = leadingNumber(response);
  const b = leadingNumber(accepted);
  return a !== null && b !== null && Math.abs(a - b) < 1e-9;
}

function matchesBlank(question: Question, response: string): boolean {
  const raw = response.trim();
  const value = normalize(raw);
  return (question.accept ?? []).some((accepted) => {
    if (raw === accepted.trim()) return true;
    const target = normalize(accepted);
    if (!target) return false;
    if (value === target || compact(raw) === compact(accepted)) return true;
    if (!question.exact && sameNumber(raw, accepted)) return true;
    return closeSpelling(value, target);
  });
}

function containsPhrase(haystack: string, phrase: string): boolean {
  const target = normalize(phrase);
  if (!target) return false;
  // Word-ish boundary so "3" does not match inside "13".
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(haystack);
}

function matchesShort(question: Question, response: string): boolean {
  const value = normalize(response);
  const tight = compact(response);
  return (question.accept ?? []).some((accepted) => {
    if (containsPhrase(value, accepted)) return true;
    const target = compact(accepted);
    if (target && tight.includes(target)) return true;
    if (!question.exact && sameNumber(response, accepted)) return true;
    return value.split(" ").some((word) => closeSpelling(word, normalize(accepted)));
  });
}

/**
 * A point counts when any of its phrases appears. Longer phrases may be word
 * stems ("evaporat"); very short ones ("as", "4", "x") must be whole words so
 * "as" does not match inside "was" or "4" inside "14".
 */
function pointCovered(point: MarkPoint, value: string, tight: string): boolean {
  return point.any.some((phrase) => {
    const target = normalize(phrase);
    if (!target) return false;
    if (target.length <= 3) return containsPhrase(value, target);
    if (value.includes(target)) return true;
    const squeezed = target.replace(/\s+/g, "");
    return squeezed.length > 2 && tight.includes(squeezed);
  });
}

export function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export interface Marking {
  correct: boolean;
  /** One sentence telling the student why. */
  feedback: string;
  covered: string[];
  missing: string[];
  earned?: number;
  possible?: number;
}

export function markAnswer(question: Question, response: { chosen?: number | null; text?: string }): Marking {
  const type = questionType(question);
  const text = response.text ?? "";

  if (type === "mcq") {
    const correct = response.chosen === question.answerIndex;
    return { correct, feedback: "", covered: [], missing: [] };
  }

  if (!text.trim()) {
    return { correct: false, feedback: "No answer was written.", covered: [], missing: (question.points ?? []).map((p) => p.label) };
  }

  if (type === "blank") {
    const correct = matchesBlank(question, text);
    return {
      correct,
      feedback: correct ? "That fills the gap correctly." : `The gap needs: ${correctAnswerText(question)}.`,
      covered: [],
      missing: [],
    };
  }

  if (question.points?.length) {
    const value = normalize(text);
    const tight = value.replace(/\s+/g, "");
    const covered = question.points.filter((p) => pointCovered(p, value, tight)).map((p) => p.label);
    const missing = question.points.filter((p) => !covered.includes(p.label)).map((p) => p.label);
    const needed = question.minPoints ?? Math.ceil(question.points.length * 0.6);
    const words = wordCount(text);
    const minWords = question.minWords ?? 0;
    const longEnough = words >= minWords;
    const correct = covered.length >= needed && longEnough;
    const feedback = !longEnough
      ? `Write a bit more: at least ${minWords} words (you wrote ${words}).`
      : correct
        ? `You covered ${covered.length} of ${question.points.length} key points.`
        : `You covered ${covered.length} of ${question.points.length} key points; ${needed} are needed.`;
    return { correct, feedback, covered, missing, earned: covered.length, possible: question.points.length };
  }

  const correct = matchesShort(question, text);
  return {
    correct,
    feedback: correct ? "That answer is accepted." : `An accepted answer is: ${correctAnswerText(question)}.`,
    covered: [],
    missing: [],
  };
}

export function correctAnswerText(question: Question): string {
  const type = questionType(question);
  if (type === "mcq") return question.options?.[question.answerIndex ?? -1] ?? "";
  if (question.modelAnswer) return question.modelAnswer;
  return question.accept?.[0] ?? "";
}

export function responseText(question: Question | undefined, answer: AnswerRecord | undefined): string {
  if (!answer) return "No answer";
  if (question && !isWritten(question)) {
    return answer.chosen >= 0 ? question.options?.[answer.chosen] ?? "No answer" : "No answer";
  }
  return answer.response?.trim() ? answer.response.trim() : "No answer";
}
