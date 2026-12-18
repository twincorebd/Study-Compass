import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type { AnswerRecord, Grade, Question, QuizMode } from "../types";
import {
  correctAnswerText, isWritten, markAnswer, mixTypes, questionType, QUESTION_TYPE_LABEL, responseText, secondsFor, wordCount,
  type Marking,
} from "../lib/questions";
import { QUESTIONS, questionsFor, SUBJECT_NAMES, topicsFor } from "../data/curriculum";
import { useStore } from "./store";
import { gradePreset } from "../lib/grade";
import { PASS_MARK, topicStats, weakTopics } from "../lib/scoring";
import { Icon } from "../components/Icon";
import { playSound } from "../lib/sound";
import { Button, IconButton, ProgressBar } from "../components/ui";
import { navigate } from "../app/router";

export interface QuizConfig {
  subjectId: string;
  topic: string;
  grade: Grade;
  mode: QuizMode;
  questionIds?: string[];
  count?: number;
  title?: string;
  timePerQuestion?: number;
  challengeId?: string;
}

interface ActiveQuiz {
  config: QuizConfig;
  questions: Question[];
}

interface PopPrompt {
  quiz: ActiveQuiz;
  description: string;
}

interface QuizContextValue {
  startQuiz: (config: QuizConfig) => void;
  openPopPreview: () => void;
  quizOpen: boolean;
}

const QuizContext = createContext<QuizContextValue | null>(null);

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuestions(config: QuizConfig, hardMode: boolean): Question[] {
  if (config.questionIds?.length) {
    return config.questionIds
      .map((id) => QUESTIONS.find((q) => q.id === id))
      .filter((q): q is Question => Boolean(q));
  }
  const bank = questionsFor(config.grade, config.subjectId);
  const primary = bank.filter((q) => q.topic === config.topic);
  const others = bank.filter((q) => q.topic !== config.topic);
  const target = config.count ?? gradePreset(config.grade).practiceQuestions;

  if (hardMode) {
    const hardFirst = (items: Question[]) =>
      [...items].sort((a, b) => (b.difficulty === "hard" ? 1 : 0) - (a.difficulty === "hard" ? 1 : 0));
    return mixTypes([...hardFirst(primary), ...hardFirst(others)].slice(0, Math.max(3, target)));
  }

  const list = [...primary];
  for (const question of others) {
    if (list.length >= target) break;
    list.push(question);
  }
  return mixTypes(list.slice(0, Math.max(3, Math.min(target, list.length))));
}

/** Pop quizzes are about two minutes, so they skip long written answers. */
const quickQuestions = (items: Question[]) => items.filter((q) => questionType(q) !== "long");

function buildPopQuiz(
  attempts: ReturnType<typeof useStore>["state"]["attempts"],
  grade: Grade,
  studentId: string,
) {
  const relevant = attempts.filter((a) => a.studentId === studentId);
  const weak = weakTopics(relevant, 6).filter((t) => t.grade === grade);
  const learned = topicStats(relevant)
    .filter((t) => t.grade === grade && t.percent >= 80)
    .sort((a, b) => b.percent - a.percent);

  const weakPick = weak[0] ?? null;
  const learnedPick =
    learned.find((l) => l.subjectId === (weakPick?.subjectId ?? l.subjectId) && l.topic !== weakPick?.topic) ??
    learned[0] ??
    null;

  const subjectId = weakPick?.subjectId ?? learnedPick?.subjectId ?? "math";
  const weakTopic = weakPick?.topic ?? topicsFor(grade, subjectId)[0];
  const learnedTopic =
    learnedPick?.topic ?? topicsFor(grade, subjectId).find((t) => t !== weakTopic) ?? weakTopic;

  const picked: Question[] = [];
  for (const q of mixTypes(quickQuestions(questionsFor(grade, subjectId, weakTopic)))) {
    if (picked.length < 2) picked.push(q);
  }
  for (const q of mixTypes(quickQuestions(questionsFor(grade, subjectId, learnedTopic)))) {
    if (picked.length < 3 && !picked.some((p) => p.id === q.id)) picked.push(q);
  }
  if (picked.length < 3) {
    for (const q of shuffle(quickQuestions(questionsFor(grade, subjectId)))) {
      if (picked.length < 3 && !picked.some((p) => p.id === q.id)) picked.push(q);
    }
  }

  const mixed = shuffle(picked).slice(0, 3);
  const description = weakPick
    ? `Two questions on ${weakTopic.toLowerCase()} (your trickiest topic) and one you have already learned${
        learnedPick ? ` (${learnedTopic.toLowerCase()})` : ""
      }.`
    : `Three quick questions across ${SUBJECT_NAMES[subjectId] ?? "your subjects"} to keep your streak alive.`;

  return {
    quiz: {
      config: {
        subjectId,
        topic: weakTopic,
        grade,
        mode: "pop" as const,
        title: "Pop quiz",
        questionIds: mixed.map((q) => q.id),
      },
      questions: mixed,
    },
    description,
  };
}

export function QuizProvider({ children }: { children: ReactNode }) {
  const { activeProfile, activeStudent, state } = useStore();
  const [quiz, setQuiz] = useState<ActiveQuiz | null>(null);
  const [prompt, setPrompt] = useState<PopPrompt | null>(null);
  const [snoozeUntil, setSnoozeUntil] = useState(0);
  const [round, setRound] = useState(0);

  const startQuiz = useCallback(
    (config: QuizConfig) => {
      const hardMode = Boolean(config.mode === "hard" || activeStudent?.settings.hardMode);
      const effective: QuizConfig = {
        ...config,
        timePerQuestion: config.timePerQuestion ?? (hardMode ? 20 : undefined),
      };
      const questions = buildQuestions(effective, hardMode);
      if (!questions.length) return;
      setQuiz({ config: effective, questions });
      setPrompt(null);
      setRound((r) => r + 1);
      if (typeof document !== "undefined") document.body.classList.add("modal-open");
    },
    [activeStudent?.settings.hardMode],
  );

  const closeQuiz = useCallback(() => {
    setQuiz(null);
    if (typeof document !== "undefined") document.body.classList.remove("modal-open");
  }, []);

  const openPopPreview = useCallback(() => {
    if (!activeStudent || quiz) return;
    const grade = (activeStudent.grade ?? 7) as Grade;
    const built = buildPopQuiz(state.attempts, grade, activeStudent.id);
    setPrompt(built);
    setRound((r) => r + 1);
  }, [activeStudent, quiz, state.attempts]);

  const pop = activeStudent?.settings.popQuiz;

  useEffect(() => {
    if (!activeStudent || activeProfile?.role !== "student" || !pop?.enabled) return;
    if (quiz || prompt) return;

    const grade = (activeStudent.grade ?? 7) as Grade;
    const freqMinutes = pop.frequency === "often" ? 5 : pop.frequency === "rare" ? 45 : 20;
    const now = new Date();
    const inWindow =
      now.getHours() >= pop.startHour && now.getHours() < pop.endHour;
    const target = new Date(now);
    if (inWindow) {
      target.setMinutes(target.getMinutes() + freqMinutes + Math.floor(Math.random() * freqMinutes));
    } else {
      if (now.getHours() >= pop.endHour) target.setDate(target.getDate() + 1);
      target.setHours(pop.startHour, Math.floor(Math.random() * 25), 0, 0);
    }
    const delay = Math.max(60_000, target.getTime() - Date.now(), snoozeUntil - Date.now());
    const timer = window.setTimeout(() => {
      if (document.querySelector(".modal-overlay")) {
        setSnoozeUntil(Date.now() + 5 * 60_000);
        return;
      }
      const built = buildPopQuiz(state.attempts, grade, activeStudent.id);
      setPrompt(built);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [
    activeStudent,
    activeProfile?.role,
    pop?.enabled,
    pop?.frequency,
    pop?.startHour,
    pop?.endHour,
    quiz,
    prompt,
    snoozeUntil,
    state.attempts,
  ]);

  const handleSnooze = () => {
    setPrompt(null);
    setSnoozeUntil(Date.now() + 10 * 60_000);
    setRound((r) => r + 1);
  };

  return (
    <QuizContext.Provider value={{ startQuiz, openPopPreview, quizOpen: Boolean(quiz) }}>
      {children}
      {quiz ? (
        <QuizRunner
          key={`${quiz.config.subjectId}-${quiz.config.topic}-${round}`}
          active={quiz}
          onClose={closeQuiz}
        />
      ) : null}
      {prompt ? (
        <PopPromptCard
          prompt={prompt}
          onStart={() => {
            setQuiz(prompt.quiz);
            setPrompt(null);
            setRound((r) => r + 1);
          }}
          onSnooze={handleSnooze}
          onSkip={() => {
            setPrompt(null);
            setSnoozeUntil(Date.now() + 20 * 60_000);
            setRound((r) => r + 1);
          }}
        />
      ) : null}
    </QuizContext.Provider>
  );
}

export function useQuiz(): QuizContextValue {
  const ctx = useContext(QuizContext);
  if (!ctx) throw new Error("useQuiz must be used inside QuizProvider");
  return ctx;
}

/* ------------------------------ Pop prompt -------------------------------- */
function PopPromptCard({
  prompt,
  onStart,
  onSnooze,
  onSkip,
}: {
  prompt: PopPrompt;
  onStart: () => void;
  onSnooze: () => void;
  onSkip: () => void;
}) {
  useEffect(() => {
    playSound("popQuiz");
  }, []);
  return createPortal(
    <div className="quiz-overlay quiz-overlay-pop" role="presentation">
      <div className="pop-card" role="dialog" aria-modal="true" aria-labelledby="pop-title">
        <span className="pop-orbit"><Icon name="sparkles" size={26} /></span>
        <span className="pill pill-accent">Pop quiz</span>
        <h2 id="pop-title">A quick brain stretch?</h2>
        <p>{prompt.description}</p>
        <div className="pop-meta">
          <span><Icon name="timer" size={15} /> 2 minutes</span>
          <span><Icon name="target" size={15} /> {SUBJECT_NAMES[prompt.quiz.config.subjectId] ?? "Study"}</span>
        </div>
        <div className="pop-actions">
          <Button size="lg" icon="play" onClick={onStart}>Start now</Button>
          <Button variant="secondary" onClick={onSnooze}>Snooze 10 min</Button>
          <button type="button" className="link-btn" onClick={onSkip}>Skip this one</button>
        </div>
        <p className="pop-foot">Pop quizzes mix weak topics with things you already know. You can turn them off in Settings.</p>
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------ Quiz runner -------------------------------- */
function QuizRunner({ active, onClose }: { active: ActiveQuiz; onClose: () => void }) {
  const { activeStudent, saveAttempt, state, recordChallengeResult } = useStore();
  const { config, questions } = active;
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [marking, setMarking] = useState<Marking | null>(null);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  // The timer fires checkAnswer from an old closure, so it reads the latest
  // choice / typed answer from here instead of from state.
  const latest = useRef({ selected, text });
  latest.current = { selected, text };
  const saved = useRef(false);
  const startedAt = useRef(Date.now());
  const passedBefore = useRef(
    state.attempts.some(
      (attempt) =>
        attempt.studentId === activeStudent?.id &&
        attempt.quizKey === `${config.grade}:${config.subjectId}:${config.topic}` &&
        attempt.percent >= PASS_MARK,
    ),
  );
  const question = questions[index];
  const type = questionType(question);
  const written = type !== "mcq";
  const questionSeconds = config.timePerQuestion ? secondsFor(question, config.timePerQuestion) : 0;
  const canCheck = written ? text.trim().length > 0 : selected !== null;
  const hard = config.mode === "hard" || activeStudent?.settings.hardMode;
  const score = answers.filter((answer) => answer.correct).length;
  const percent = Math.round((score / questions.length) * 100);
  const passed = percent >= PASS_MARK;

  useEffect(() => {
    setTimeLeft(questionSeconds);
  }, [index, questionSeconds]);

  useEffect(() => {
    playSound("quizStart");
  }, []);

  // A soft tick for each of the last five seconds.
  useEffect(() => {
    if (questionSeconds && !checked && !finished && timeLeft > 0 && timeLeft <= 5) playSound("tick");
  }, [timeLeft, questionSeconds, checked, finished]);

  useEffect(() => {
    if (!questionSeconds || checked || finished) return;
    const timer = window.setInterval(() => {
      setTimeLeft((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          playSound("timeUp");
          window.setTimeout(() => checkAnswer(), 0);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionSeconds, checked, index, finished]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (finished) {
        if (event.key === "Escape") onClose();
        return;
      }
      const target = event.target as HTMLElement | null;
      const inTextArea = target?.tagName === "TEXTAREA";
      const typing = inTextArea || (target?.tagName === "INPUT" && (target as HTMLInputElement).type === "text");
      if (!checked && !written && !typing && ["1", "2", "3", "4"].includes(event.key)) {
        const choice = Number(event.key) - 1;
        if (choice < (question.options?.length ?? 0)) {
          playSound("select");
          setSelected(choice);
        }
      }
      if (!checked && event.key === "Enter" && canCheck) {
        // In a long answer, Enter makes a new line; Ctrl/⌘ + Enter checks it.
        if (inTextArea && !(event.ctrlKey || event.metaKey)) return;
        event.preventDefault();
        checkAnswer();
        return;
      }
      if (checked && (event.key === "Enter" || (event.key === "ArrowRight" && !typing))) {
        event.preventDefault();
        next();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked, finished, selected, text, index, answers]);

  function checkAnswer() {
    if (checked) return;
    const { selected: chosenNow, text: typedNow } = latest.current;
    const result = markAnswer(question, { chosen: chosenNow, text: typedNow });
    const record: AnswerRecord = written
      ? {
          questionId: question.id,
          topic: question.topic,
          chosen: -1,
          correct: result.correct,
          response: typedNow.trim(),
          ...(result.possible ? { earned: result.earned, possible: result.possible } : {}),
        }
      : { questionId: question.id, topic: question.topic, chosen: chosenNow ?? -1, correct: result.correct };
    playSound(result.correct ? "correct" : result.possible && result.earned ? "partial" : "wrong");
    setMarking(result);
    setAnswers((prev) => [...prev, record]);
    setChecked(true);
  }

  function next() {
    if (index < questions.length - 1) {
      setIndex(index + 1);
      setSelected(null);
      setText("");
      setMarking(null);
      setChecked(false);
      return;
    }
    const finalAnswers = answers;
    const finalScore = finalAnswers.filter((a) => a.correct).length;
    playSound(config.challengeId ? "arena" : Math.round((finalScore / questions.length) * 100) >= PASS_MARK ? "fanfare" : "finish");
    setFinished(true);
    if (!saved.current && activeStudent) {
      saved.current = true;
      saveAttempt({
        studentId: activeStudent.id,
        subjectId: config.subjectId,
        grade: config.grade,
        topic: config.topic,
        score: finalScore,
        total: questions.length,
        mode: config.mode,
        answers: finalAnswers,
      });
      if (config.challengeId) {
        recordChallengeResult({
          challengeId: config.challengeId,
          score: finalScore,
          total: questions.length,
          seconds: Math.max(1, Math.round((Date.now() - startedAt.current) / 1000)),
        });
      }
    }
  }

  const alreadyPassed = passedBefore.current;
  const arena = config.challengeId ? state.challenges.find((item) => item.id === config.challengeId) : null;
  const arenaSorted = arena
    ? [...arena.entries].sort((a, b) => b.score - a.score || a.seconds - b.seconds)
    : [];
  const arenaEntry = arenaSorted.find((entry) => entry.studentId === activeStudent?.id);
  const arenaRank = arenaEntry ? arenaSorted.findIndex((entry) => entry.studentId === activeStudent?.id) + 1 : null;

  return createPortal(
    <div className="quiz-overlay" role="presentation">
      <div className="quiz-shell" role="dialog" aria-modal="true" aria-labelledby="quiz-title">
        <header className="quiz-head">
          <div className="quiz-brand">
            <span className="logo-mark logo-mark-sm"><Icon name="compass" size={18} /></span>
            <span>Study Compass</span>
          </div>
          <div className="quiz-head-meta">
            <span className="pill">{SUBJECT_NAMES[config.subjectId] ?? "Study"} · {config.topic}</span>
            {hard ? <span className="pill pill-warn"><Icon name="flame" size={13} /> Hard mode</span> : null}
            <IconButton icon="x" label="Exit quiz" onClick={onClose} />
          </div>
        </header>

        {!finished ? (
          <div className="quiz-body">
            <div className="quiz-progress">
              <div className="quiz-progress-text">
                <span>Question {index + 1} of {questions.length}</span>
                {questionSeconds ? (
                  <span className={`quiz-timer ${timeLeft <= 5 ? "is-low" : ""}`}>
                    <Icon name="timer" size={15} /> {timeLeft}s
                  </span>
                ) : null}
              </div>
              <ProgressBar value={index + (checked ? 1 : 0)} max={questions.length} tone="accent" />
            </div>

            <div className="quiz-question">
              <span className="quiz-topic">{question.topic} · {QUESTION_TYPE_LABEL[type]}</span>
              <h2 id="quiz-title">{question.prompt}</h2>
              {type === "long" ? (
                <div className="quiz-written">
                  <label className="sr-only" htmlFor={`answer-${question.id}`}>Your answer</label>
                  <textarea
                    id={`answer-${question.id}`}
                    className="quiz-textarea"
                    rows={6}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    disabled={checked}
                    autoFocus
                    placeholder="Write your answer in full sentences…"
                  />
                  <span className="quiz-wordcount">
                    {wordCount(text)} word{wordCount(text) === 1 ? "" : "s"}
                    {question.minWords ? ` · aim for at least ${question.minWords}` : ""}
                    {question.points?.length ? ` · marked on ${question.points.length} key points` : ""}
                  </span>
                </div>
              ) : written ? (
                <div className="quiz-written">
                  <label className="sr-only" htmlFor={`answer-${question.id}`}>Your answer</label>
                  <input
                    id={`answer-${question.id}`}
                    type="text"
                    className={`quiz-input ${checked ? (marking?.correct ? "is-correct" : "is-wrong") : ""}`}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    disabled={checked}
                    autoFocus
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={type === "blank" ? "Type the missing word or number" : "Type a short answer"}
                  />
                </div>
              ) : (
              <fieldset className="quiz-options">
                <legend className="sr-only">Choose your answer</legend>
                {(question.options ?? []).map((option, optionIndex) => {
                  const isChosen = selected === optionIndex;
                  const isCorrect = question.answerIndex === optionIndex;
                  const stateClass = checked
                    ? isCorrect
                      ? "is-correct"
                      : isChosen
                        ? "is-wrong"
                        : ""
                    : isChosen
                      ? "is-chosen"
                      : "";
                  return (
                    <label key={option} className={`quiz-option ${stateClass}`}>
                      <input
                        type="radio"
                        name={`question-${question.id}`}
                        value={optionIndex}
                        checked={isChosen}
                        onChange={() => {
                          playSound("select");
                          setSelected(optionIndex);
                        }}
                        disabled={checked}
                      />
                      <span className="quiz-letter">{String.fromCharCode(65 + optionIndex)}</span>
                      <span className="quiz-option-text">{option}</span>
                      {checked && isCorrect ? <Icon name="check" size={18} /> : null}
                      {checked && isChosen && !isCorrect ? <Icon name="x" size={18} /> : null}
                    </label>
                  );
                })}
              </fieldset>
              )}

              {checked ? (
                <div className={`quiz-explanation ${marking?.correct ? "is-good" : "is-bad"}`}>
                  <strong>
                    {marking?.correct ? "Correct!" : (written ? !text.trim() : selected === null) ? "Time's up" : "Not quite"}
                  </strong>
                  {written && marking?.feedback && (question.points?.length || !text.trim()) ? <p>{marking.feedback}</p> : null}
                  {written && marking && (marking.covered.length || marking.missing.length) ? (
                    <ul className="quiz-points">
                      {marking.covered.map((label) => (
                        <li key={label} className="is-good"><Icon name="check" size={14} /> {label}</li>
                      ))}
                      {marking.missing.map((label) => (
                        <li key={label} className="is-bad"><Icon name="x" size={14} /> {label}</li>
                      ))}
                    </ul>
                  ) : null}
                  {written ? (
                    <p className="quiz-model">
                      <span>{type === "long" || question.points?.length ? "Model answer" : "Accepted answer"}:</span> {correctAnswerText(question)}
                    </p>
                  ) : null}
                  <p>{question.explanation}</p>
                </div>
              ) : null}

              <div className="quiz-actions">
                <span className="quiz-keyhint">
                  {type === "mcq"
                    ? "Tip: press 1–4 to answer, Enter to continue."
                    : type === "long"
                      ? "Tip: press Ctrl/⌘ + Enter to check, Enter to continue."
                      : "Tip: press Enter to check, Enter again to continue."}
                </span>
                {checked ? (
                  <Button iconAfter="arrow-right" onClick={next}>
                    {index === questions.length - 1 ? "See results" : "Next question"}
                  </Button>
                ) : (
                  <Button onClick={checkAnswer} disabled={!canCheck} icon="check">
                    Check answer
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="quiz-body quiz-results">
            <div className={`result-hero ${passed ? "is-pass" : "is-retry"}`}>
              <span className="result-icon"><Icon name={passed ? "trophy" : "target"} size={30} /></span>
              <div className="result-score">
                <strong>{percent}%</strong>
                <span>{score} of {questions.length} correct</span>
              </div>
              <div className="result-copy">
                <h2 id="quiz-title">{passed ? "Quiz passed!" : "Keep going — you are close"}</h2>
                {arena && arenaEntry ? (
                  <p className="result-arena">
                    <Icon name="trophy" size={15} /> Arena: <strong>#{arenaRank}</strong> of {arenaSorted.length} · best {arenaEntry.score}/{arenaEntry.total}
                  </p>
                ) : null}
                <p>
                  {config.challengeId
                    ? "Your best arena score is saved. Open the Arena to see the full board."
                    : passed
                      ? alreadyPassed
                        ? "You already had this quiz on the board this month, so your leaderboard count stays the same."
                        : "This distinct quiz now counts toward your monthly leaderboard."
                      : `The pass mark is ${PASS_MARK}%. The explanations below show what to review next.`}
                </p>
              </div>
            </div>

            <div className="result-review">
              <h3>Answer review</h3>
              {questions.map((q, i) => {
                const answer = answers[i];
                const correct = answer?.correct;
                return (
                  <div className="review-row" key={`${q.id}-${i}`}>
                    <span className={`review-mark ${correct ? "is-good" : "is-bad"}`}>
                      <Icon name={correct ? "check" : "x"} size={15} />
                    </span>
                    <div>
                      <strong>{q.prompt}</strong>
                      <p>
                        {correct
                          ? "You got this one."
                          : `Your answer: ${responseText(q, answer)} · ${isWritten(q) && (q.points?.length || q.modelAnswer) ? "Model answer" : "Correct"}: ${correctAnswerText(q)}`}
                        {answer?.possible ? ` (${answer.earned ?? 0} of ${answer.possible} key points)` : ""}
                      </p>
                      <p className="review-explanation">{q.explanation}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="quiz-actions result-actions">
              <Button variant="secondary" icon="refresh" onClick={onClose}>Done</Button>
              <Button
                variant="soft"
                icon="sparkles"
                onClick={() => {
                  onClose();
                  navigate(`/assistant?subject=${config.subjectId}&topic=${encodeURIComponent(config.topic)}`);
                }}
              >
                Ask Study Compass about this
              </Button>
              <Button icon="check" onClick={onClose}>Close</Button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
