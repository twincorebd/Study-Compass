import type { Deck, Grade, Note, PersonalNote, Question, QuizAttempt } from "../types";
import { findNote, notesFor, questionsFor, topicsFor } from "../data/curriculum";
import { quizKey, weakTopics, type TopicStat } from "./scoring";
import { correctAnswerText } from "./questions";
import { SUBJECT_NAMES } from "../data/curriculum";

const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "but", "is", "are", "was", "were", "be", "been", "being", "to", "of", "in",
  "on", "at", "for", "with", "by", "from", "as", "that", "this", "these", "those", "it", "its", "i", "me",
  "my", "we", "our", "you", "your", "he", "she", "they", "them", "his", "her", "their", "do", "does", "did",
  "can", "could", "should", "would", "will", "what", "why", "how", "when", "where", "which", "who", "please",
  "help", "explain", "tell", "about", "give", "show", "need", "want", "understand", "mean", "means",
]);

export type AssistantMode = "question" | "hint" | "example" | "flashcards";

export interface DraftCard {
  front: string;
  back: string;
}

export interface OfflineAnswer {
  title: string;
  paragraphs: string[];
  bullets: string[];
  note?: Note;
  topic?: string;
  suggestedQuestions: Question[];
  draftCards: DraftCard[];
  reason?: string;
  followUp?: string;
  confidence: "notes" | "general";
  /** false when the question is outside the reviewed notes. */
  matched: boolean;
  /** The student's own note that best matches the question (question mode only). Not reviewed. */
  personal?: PersonalMatch;
}

export interface PersonalMatch {
  note: PersonalNote;
  /** The sentences of the note's body that share the most words with the question. */
  quote: string[];
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function noteScore(note: Note, tokens: string[], raw: string): number {
  const haystack = `${note.title} ${note.topic} ${note.summary} ${note.keyIdeas.join(" ")} ${note.workedExample?.prompt ?? ""}`.toLowerCase();
  let score = 0;
  for (const token of tokens) {
    if (haystack.includes(token)) score += 3;
    if (note.topic.toLowerCase().includes(token)) score += 4;
    if (note.title.toLowerCase().includes(token)) score += 2;
  }
  if (raw && note.topic.toLowerCase().includes(raw.toLowerCase())) score += 5;
  return score;
}

/** Words that say what kind of help is wanted, not what it is about. */
const REQUEST_WORDS = new Set([
  "notes", "note", "flashcards", "flashcard", "cards", "card", "hint", "worked", "example", "topic", "simply",
  "quiz", "practice", "practise", "turn", "make", "into", "study", "learn", "mathematics", "maths", "math",
  "science", "english", "subject", "something", "stuff",
]);

export interface NoteMatch {
  note: Note | null;
  /**
   * true when the question named something the notes cover, or asked for
   * nothing specific (so the weakest topic is a fair suggestion). false when the
   * student asked about something the reviewed notes do not cover at all.
   */
  matched: boolean;
}

export function matchNote(question: string, grade: Grade, subjectId: string, attempts: QuizAttempt[]): NoteMatch {
  const tokens = tokenize(question);
  const notes = notesFor(grade, subjectId);
  if (!notes.length) return { note: null, matched: false };
  const ranked = notes
    .map((note) => ({ note, score: noteScore(note, tokens, question) }))
    .sort((a, b) => b.score - a.score);
  if (ranked[0].score > 0) return { note: ranked[0].note, matched: true };

  // A specific question with no keyword match is outside the notes: say so
  // instead of pretending it is about the weakest topic.
  const specific = tokens.some((token) => !REQUEST_WORDS.has(token));
  if (specific) return { note: null, matched: false };

  // A general request ("help me study"): suggest the weakest topic in this subject.
  const weak = weakTopics(attempts.filter((a) => a.subjectId === subjectId), 1)[0];
  const byWeak = weak ? notes.find((n) => n.topic === weak.topic) : undefined;
  return { note: byWeak ?? notes[0], matched: true };
}

/**
 * Finds the student's own note that best matches the question, with the same
 * word matching as the reviewed notes: a question word in the title scores 4,
 * in the body 2. Words that only say what kind of help is wanted are skipped.
 */
export function matchPersonalNote(question: string, subjectId: string, personalNotes: PersonalNote[]): PersonalMatch | null {
  const tokens = tokenize(question).filter((token) => !REQUEST_WORDS.has(token));
  if (!tokens.length) return null;
  let best: { note: PersonalNote; score: number } | null = null;
  for (const note of personalNotes) {
    if (note.subjectId !== subjectId) continue;
    const title = note.title.toLowerCase();
    const body = note.body.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (title.includes(token)) score += 4;
      if (body.includes(token)) score += 2;
    }
    if (score > 0 && (!best || score > best.score)) best = { note, score };
  }
  if (!best) return null;

  // Split into lines and sentences ("1. Find…" stays one piece), then keep up
  // to three that share the most words with the question, in their own order.
  const sentences = best.note.body
    .split(/\n+|(?<=[^\d\s][.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const scored = sentences.map((text, index) => ({
    text,
    index,
    hits: tokens.filter((token) => text.toLowerCase().includes(token)).length,
  }));
  const relevant = scored.filter((s) => s.hits > 0).sort((a, b) => b.hits - a.hits || a.index - b.index).slice(0, 3);
  const quote = (relevant.length ? relevant.sort((a, b) => a.index - b.index) : scored.slice(0, 3)).map((s) => s.text);
  return { note: best.note, quote };
}

export function findRelevantNote(question: string, grade: Grade, subjectId: string, attempts: QuizAttempt[]): Note | null {
  return matchNote(question, grade, subjectId, attempts).note;
}

function bestKeyIdeas(note: Note, tokens: string[]): string[] {
  const scored = note.keyIdeas
    .map((idea) => ({
      idea,
      score: tokens.reduce((sum, token) => (idea.toLowerCase().includes(token) ? sum + 1 : sum), 0),
    }))
    .sort((a, b) => b.score - a.score);
  const top = scored.filter((s) => s.score > 0).map((s) => s.idea);
  return (top.length ? top : note.keyIdeas).slice(0, 3);
}

export function draftCardsFromNote(note: Note, includeQuestions = true): DraftCard[] {
  const cards: DraftCard[] = [
    { front: `What is the big idea of ${note.topic}?`, back: note.summary },
  ];
  for (const idea of note.keyIdeas.slice(0, 3)) {
    const colon = idea.split(":");
    if (colon.length > 1 && colon[0].length < 70) {
      cards.push({ front: `${colon[0].trim()}?`, back: colon.slice(1).join(":").trim() });
    } else if (idea.includes("=")) {
      const [left, ...right] = idea.split("=");
      cards.push({ front: `Complete the rule: ${left.trim()} = ?`, back: right.join("=").trim() });
    } else {
      const opening = idea.replace(/^(The|A|An)\s+/i, "").split(" ").slice(0, 5).join(" ");
      cards.push({ front: `What should you remember about “${opening}…”?`, back: idea });
    }
  }
  if (includeQuestions) {
    const qs = questionsFor(note.grade, note.subjectId, note.topic).slice(0, 2);
    for (const q of qs) {
      cards.push({
        front: q.prompt,
        back: `${correctAnswerText(q)} — ${q.explanation}`,
      });
    }
  }
  return cards;
}

export function offlineAnswer(params: {
  question: string;
  mode: AssistantMode;
  grade: Grade;
  subjectId: string;
  attempts: QuizAttempt[];
  /** The student's own notes. Only searched in question mode; never sent to the live AI. */
  personalNotes?: PersonalNote[];
}): OfflineAnswer {
  const { question, mode, grade, subjectId, attempts } = params;
  const { note } = matchNote(question, grade, subjectId, attempts);
  const subject = SUBJECT_NAMES[subjectId] ?? "this subject";
  const personal = mode === "question" ? matchPersonalNote(question, subjectId, params.personalNotes ?? []) : null;

  if (!note && personal) {
    return {
      title: `From your own note “${personal.note.title}”`,
      paragraphs: [
        `This is not in your reviewed Grade ${grade} ${subject} notes, so check your note with your teacher. The reviewed notes cover these topics:`,
      ],
      bullets: topicsFor(grade, subjectId),
      suggestedQuestions: [],
      draftCards: [],
      confidence: "general",
      matched: false,
      personal,
    };
  }

  if (!note) {
    const hasNotes = notesFor(grade, subjectId).length > 0;
    return {
      title: hasNotes ? `Not in your Grade ${grade} ${subject} notes` : `I can help with ${subject}`,
      paragraphs: [
        hasNotes
          ? `I could not find this in your reviewed Grade ${grade} ${subject} notes, so I will not guess from them. Pick one of the topics they do cover, or ask your teacher.`
          : `There are no review notes for ${subject} in Grade ${grade} yet. Try one of the topics below, or check with your teacher.`,
      ],
      bullets: topicsFor(grade, subjectId),
      suggestedQuestions: [],
      draftCards: [],
      confidence: "general",
      matched: false,
    };
  }

  const tokens = tokenize(question);
  const ideas = bestKeyIdeas(note, tokens);
  const questions = questionsFor(grade, subjectId, note.topic);
  const draftCards = draftCardsFromNote(note);

  if (mode === "hint") {
    const picked = questions.find((q) => tokens.some((t) => q.prompt.toLowerCase().includes(t))) ?? questions[0];
    return {
      title: `Hint · ${note.topic}`,
      paragraphs: [picked ? picked.hint : note.keyIdeas[0]],
      bullets: note.keyIdeas.slice(0, 2),
      note,
      topic: note.topic,
      suggestedQuestions: picked ? [picked] : questions.slice(0, 2),
      draftCards,
      reason: `A hint from your “${note.title}” notes. Try the question again before opening the answer.`,
      confidence: "notes",
      matched: true,
    };
  }

  if (mode === "example") {
    const example = note.workedExample;
    return {
      title: `Worked example · ${note.topic}`,
      paragraphs: example
        ? [`${example.prompt}`, ...example.steps]
        : [note.summary, ...note.keyIdeas.slice(0, 2)],
      bullets: [],
      note,
      topic: note.topic,
      suggestedQuestions: questions.slice(0, 3),
      draftCards,
      followUp: "Now try one of the practice questions below without looking at the steps.",
      confidence: "notes",
      matched: true,
    };
  }

  if (mode === "flashcards") {
    return {
      title: `Draft flashcards · ${note.topic}`,
      paragraphs: [
        `I made ${draftCards.length} draft cards from “${note.title}” and two practice questions.`,
        "Review and edit them before saving — you know which wording works best for you.",
      ],
      bullets: [],
      note,
      topic: note.topic,
      suggestedQuestions: questions.slice(0, 2),
      draftCards,
      confidence: "notes",
      matched: true,
    };
  }

  // Question mode
  const lead =
    ideas.length && tokens.length
      ? `From your ${personal ? "reviewed " : ""}“${note.title}” notes: ${ideas[0]}`
      : `${personal ? "From your reviewed notes: " : ""}${note.summary}`;
  const extras = ideas.slice(1, 3);
  return {
    title: `Answer · ${note.topic}`,
    paragraphs: [lead],
    bullets: extras,
    note,
    topic: note.topic,
    suggestedQuestions: questions.slice(0, 3),
    draftCards,
    followUp: `Want to check it stuck? Try a ${questions.length || 3}-question practice quiz on ${note.topic.toLowerCase()}.`,
    confidence: "notes",
    matched: true,
    ...(personal ? { personal } : {}),
  };
}

export interface WeaknessInsight {
  stat: TopicStat;
  note: Note | null;
  reason: string;
  cards: DraftCard[];
  questions: Question[];
  reviewCards: number;
  deck?: Deck;
}

/** Rule-based "what to work on next" based on quiz errors and flashcard reviews. */
export function weaknessInsight(
  attempts: QuizAttempt[],
  grade: Grade,
  decks: Deck[],
): WeaknessInsight | null {
  const weak = weakTopics(attempts, 8).filter((stat) => stat.grade === grade);
  if (!weak.length) {
    // No attempts in this grade yet (for example just after switching grade):
    // offer a starter topic from the current grade's own notes.
    const starter = notesFor(grade)[0];
    if (!starter) return null;
    const deck = decks.find((d) => d.subjectId === starter.subjectId && d.cards.some((c) => c.status === "review"));
    const reviewCards = deck ? deck.cards.filter((c) => c.status === "review").length : 0;
    return {
      stat: {
        subjectId: starter.subjectId,
        topic: starter.topic,
        grade,
        attempted: 0,
        correct: 0,
        percent: 0,
        wrong: 0,
        lastAttempt: "",
      },
      note: starter,
      reason: `You have not tried a Grade ${grade} quiz yet. Start with ${starter.topic.toLowerCase()} — three short questions will show what you already remember.${reviewCards ? ` You also have ${reviewCards} card${reviewCards === 1 ? "" : "s"} marked “Review again”.` : ""}`,
      cards: draftCardsFromNote(starter, false),
      questions: questionsFor(grade, starter.subjectId, starter.topic),
      reviewCards,
      deck,
    };
  }
  const stat = weak[0];
  const note = findNote(grade, stat.subjectId, stat.topic) ?? null;
  const deck = decks.find((d) => d.subjectId === stat.subjectId && d.cards.some((c) => c.status === "review"));
  const reviewCards = deck ? deck.cards.filter((c) => c.status === "review").length : 0;
  const cards = note ? draftCardsFromNote(note, false) : [];
  const questions = questionsFor(grade, stat.subjectId, stat.topic);
  const reason = [
    `You have missed ${stat.wrong} of ${stat.attempted} questions on ${stat.topic.toLowerCase()} (${stat.percent}% correct).`,
    reviewCards ? `${reviewCards} flashcard${reviewCards === 1 ? " is" : "s are"} marked “Review again”.` : "",
    "That combination usually means a quick re-read, a few cards, then one short quiz.",
  ]
    .filter(Boolean)
    .join(" ");

  return { stat, note, reason, cards, questions, reviewCards, deck };
}

export function buildAiContext(params: {
  grade: Grade;
  subjectId: string;
  attempts: QuizAttempt[];
  question: string;
}): string {
  const { grade, subjectId, attempts, question } = params;
  // Only a note that actually matches the question is sent; an unrelated
  // excerpt would steer the model toward the wrong topic.
  const note = findRelevantNote(question, grade, subjectId, attempts);
  const weak = weakTopics(attempts.filter((a) => a.subjectId === subjectId), 2);
  const lines = [
    `Subjects: Mathematics, Science, English.`,
    `Grade ${grade} ${SUBJECT_NAMES[subjectId]} topics: ${topicsFor(grade, subjectId).join(", ")}.`,
  ];
  if (!note) lines.push("This question is not covered by the student's reviewed notes. Answer it generally and suggest checking with their teacher.");
  if (note) {
    lines.push(`Relevant note “${note.title}”: ${note.summary}`);
    lines.push(`Key ideas: ${note.keyIdeas.join(" | ")}`);
    if (note.workedExample) lines.push(`Worked example: ${note.workedExample.prompt} ${note.workedExample.steps.join(" ")}`);
  }
  if (weak.length) {
    lines.push(`Recent mistakes: ${weak.map((w) => `${w.topic} (${w.wrong} wrong of ${w.attempted})`).join("; ")}.`);
  }
  return lines.join("\n");
}

export interface LiveAiResult {
  ok: boolean;
  text?: string;
  model?: string;
  reason?: string;
}

export async function askLiveAssistant(payload: {
  question: string;
  subject: string;
  grade: number;
  mode: string;
  context: string;
}): Promise<LiveAiResult> {
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 90_000);
    const response = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    window.clearTimeout(timeout);
    if (!response.ok) return { ok: false, reason: `HTTP ${response.status}` };
    const data = await response.json();
    if (!data?.ok || typeof data.text !== "string") return { ok: false, reason: data?.reason ?? "bad-response" };
    return { ok: true, text: data.text, model: data.model };
  } catch {
    return { ok: false, reason: "network" };
  }
}

export const HOW_IT_WORKS = [
  "Your question is matched against the reviewed notes for your grade and subject. Common words are ignored, and words in a note's topic or title count extra.",
  "If a specific question matches none of the notes, Study Compass says it is not in your notes and lists the topics they cover, instead of guessing. Only a general request such as “help me study” uses your weakest topic in that subject (the one with the most missed questions).",
  "When you ask a question, your own notes for that subject are searched the same way (words in the title count more). If one matches, its most relevant lines are quoted and labelled as your own note, not checked by a teacher, next to any reviewed answer. Your own notes stay in your browser and are never sent to the live AI.",
  "Hints and suggested practice questions come straight from the question bank for that topic, and draft flashcards are built from the note's summary and key ideas plus two questions.",
  "The study planner ranks unfinished work by how soon it is due, whether it is a test, its priority and your weak topics, then uses each task's estimated time to fit short blocks into the minutes you have.",
  "Everything above runs offline in your browser. If a live AI model is set up on the server, Study Compass also asks it and shows its reply marked “Live AI”; if it does not answer, you see the notes answer instead.",
];

export function liveAiDisclaimer(): string {
  return "AI can make mistakes. Check important answers against your notes or with your teacher.";
}

/** Keep local-model answers readable even if the model slips into Markdown/LaTeX. */
export function plainText(value: string): string {
  const cleaned = value
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1/$2")
    .replace(/\\times/g, "x")
    .replace(/\\div/g, "/")
    .replace(/\$\$?([^$]+)\$\$?/g, "$1")
    .replace(/\\\(|\\\)|\\\[|\\\]/g, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "- ")
    .replace(/\r\n/g, "\n")
    .replace(/\n{2,}/g, "\u0000")
    // Local models often put every sentence on its own line; keep list/step
    // lines but avoid a tower of one-line paragraphs.
    .replace(/\n(?!- |\d+\.|Step\s)/g, " ")
    .replace(/\u0000/g, "\n\n")
    .replace(/[ \t]+$/gm, "")
    .trim();

  const paragraphs = cleaned.split(/\n{2,}/).filter(Boolean);
  const hasSteps = paragraphs.some((paragraph) => /^(?:- |\d+\.|Step\s)/i.test(paragraph));
  if (paragraphs.length > 2 && !hasSteps) {
    const merged: string[] = [];
    for (const paragraph of paragraphs) {
      const last = merged[merged.length - 1];
      if (last && last.length + paragraph.length < 320) merged[merged.length - 1] = `${last} ${paragraph}`;
      else merged.push(paragraph);
    }
    return merged.join("\n\n");
  }
  return cleaned;
}

export function assistantQuizKey(grade: number, subjectId: string, topic: string): string {
  return quizKey(grade, subjectId, topic);
}
