import { useMemo, useState } from "react";
import { useStore } from "../../state/store";
import { useQuiz } from "../../state/quiz";
import {
  PageHeader, Card, Button, Badge, Field, EmptyState, IconButton, ProgressBar, Modal,
} from "../../components/ui";
import { Icon, type IconName } from "../../components/Icon";
import { navigate, useRoute } from "../../app/router";
import { gradePreset } from "../../lib/grade";
import { playSound } from "../../lib/sound";
import { notesFor, SUBJECT_NAMES, topicsFor } from "../../data/curriculum";
import {
  askLiveAssistant, buildAiContext, HOW_IT_WORKS, liveAiDisclaimer, offlineAnswer, plainText, weaknessInsight,
  type AssistantMode, type DraftCard, type OfflineAnswer, type PersonalMatch,
} from "../../lib/assistant";
import { buildStudyPlan, planTotal } from "../../lib/planner";
import { weakTopics } from "../../lib/scoring";
import { dueLabel, uid } from "../../lib/date";
import { subjectIcon } from "../../lib/subjects";
import type { Grade, PlanBlock } from "../../types";

const MODES: { value: AssistantMode; label: string; icon: IconName }[] = [
  { value: "question", label: "Ask a question", icon: "search" },
  { value: "hint", label: "Give me a hint", icon: "lightbulb" },
  { value: "example", label: "Worked example", icon: "book-open" },
  { value: "flashcards", label: "Notes → flashcards", icon: "layers" },
];

const BLOCK_ICON: Record<PlanBlock["kind"], IconName> = {
  homework: "book",
  revision: "book-open",
  test: "clipboard",
  practice: "target",
  flashcards: "layers",
  break: "clock",
};

export function AssistantPage() {
  const route = useRoute();
  const {
    activeProfile, activeStudent, state, toggleWork, addDeck, addCard, toast,
  } = useStore();
  const { startQuiz } = useQuiz();
  const student = activeProfile?.role === "student" ? activeProfile : activeStudent;

  const subjects = state.subjects;
  const initialSubject = route.query.get("subject");
  const [subjectId, setSubjectId] = useState(
    initialSubject && subjects.some((s) => s.id === initialSubject) ? initialSubject : subjects[0]?.id ?? "math",
  );
  const [mode, setMode] = useState<AssistantMode>(
    (route.query.get("mode") as AssistantMode) === "flashcards" ? "flashcards" : "question",
  );
  const queryTopic = route.query.get("topic");
  const [question, setQuestion] = useState(queryTopic ? `Explain ${queryTopic.toLowerCase()}` : "");
  const [answer, setAnswer] = useState<OfflineAnswer | null>(null);
  const [answerMode, setAnswerMode] = useState<AssistantMode | null>(null);
  const [askedPulse, setAskedPulse] = useState(false);
  const [aiStatus, setAiStatus] = useState<"idle" | "trying" | "live" | "offline">("idle");
  const [liveText, setLiveText] = useState<string | null>(null);
  const [aiReason, setAiReason] = useState("");
  const [minutes, setMinutes] = useState(Number(route.query.get("minutes")) || 30);
  const [focusSubject, setFocusSubject] = useState("");
  const [planVersion, setPlanVersion] = useState(0);
  const [draftOpen, setDraftOpen] = useState(false);
  const [drafts, setDrafts] = useState<DraftCard[]>([]);
  const [draftDeckId, setDraftDeckId] = useState("new");
  const [draftDeckName, setDraftDeckName] = useState("");
  const [draftError, setDraftError] = useState("");

  if (!student) return null;
  const grade = (student.grade ?? 7) as Grade;
  const preset = gradePreset(grade);
  const studentId = student.id;
  const attempts = useMemo(
    () => state.attempts.filter((a) => a.studentId === student.id),
    [state.attempts, student.id],
  );
  const decks = useMemo(
    () => state.decks.filter((d) => d.studentId === student.id),
    [state.decks, student.id],
  );
  const insight = useMemo(() => weaknessInsight(attempts, grade, decks), [attempts, grade, decks]);
  const notes = notesFor(grade, subjectId);
  const subjectDecks = decks.filter((d) => d.subjectId === subjectId);

  const planWeak = useMemo(() => weakTopics(attempts, 6), [attempts]);
  const plan = useMemo(
    () =>
      buildStudyPlan({
        minutes: Math.max(5, minutes),
        subjectId: focusSubject || null,
        work: state.work,
        subjects,
        weak: planWeak,
        decks,
        studentId: student.id,
        grade,
        maxBlockMinutes: preset.simpler ? 10 : undefined,
      }),
    // planVersion is intentionally included so students can recalculate on demand.
    [minutes, focusSubject, state.work, subjects, planWeak, decks, student.id, grade, planVersion, preset.simpler],
  );
  const planned = planTotal(plan);

  async function askWith(text: string, nextMode: AssistantMode = mode, overrideSubjectId?: string) {
    const activeSubjectId = overrideSubjectId ?? subjectId;
    const finalText = text.trim() || `Help me understand ${SUBJECT_NAMES[activeSubjectId] ?? "this subject"}.`;
    playSound("send");
    setAskedPulse(true);
    window.setTimeout(() => setAskedPulse(false), 700);
    setMode(nextMode);
    const personalNotes = state.personalNotes.filter((n) => n.studentId === studentId && n.subjectId === activeSubjectId);
    const offline = offlineAnswer({ question: finalText, mode: nextMode, grade, subjectId: activeSubjectId, attempts, personalNotes });
    setAnswer(offline);
    setAnswerMode(nextMode);
    setLiveText(null);
    setAiReason("");

    // Flashcard drafts come from the reviewed notes and are edited before saving,
    // so a generic live answer would only duplicate them.
    if (nextMode === "flashcards") {
      setAiStatus("offline");
      window.setTimeout(() => playSound("reply"), 250);
      return;
    }

    setAiStatus("trying");
    const live = await askLiveAssistant({
      question: finalText,
      subject: SUBJECT_NAMES[activeSubjectId] ?? activeSubjectId,
      grade,
      mode: nextMode,
      context: buildAiContext({ grade, subjectId: activeSubjectId, attempts, question: finalText }),
    });
    playSound("reply");
    if (live.ok && live.text) {
      setLiveText(live.text);
      setAiStatus("live");
    } else {
      setAiStatus("offline");
      setAiReason(live.reason ?? "");
    }
  }

  const openDrafts = () => {
    if (!answer) return;
    setDrafts(answer.draftCards);
    setDraftDeckId(subjectDecks[0]?.id ?? "new");
    setDraftDeckName(`${answer.note?.topic ?? "Study"} cards`);
    setDraftError("");
    setDraftOpen(true);
  };

  const saveDrafts = () => {
    const cleaned = drafts.filter((d) => d.front.trim() && d.back.trim());
    if (!cleaned.length) {
      setDraftError("Keep at least one card with a question and an answer.");
      return;
    }
    if (draftDeckId === "new") {
      if (!draftDeckName.trim()) {
        setDraftError("Give the new deck a name.");
        return;
      }
      addDeck({
        subjectId,
        name: draftDeckName.trim(),
        cards: cleaned.map((card) => ({
          id: uid("card"),
          front: card.front.trim(),
          back: card.back.trim(),
          status: "new" as const,
          reviews: 0,
        })),
      });
    } else {
      cleaned.forEach((card) => addCard(draftDeckId, { front: card.front.trim(), back: card.back.trim() }));
      toast(`${cleaned.length} cards added to your deck`, "success");
    }
    setDraftOpen(false);
  };

  const startSuggestedQuiz = () => {
    if (!answer) return;
    const ids = answer.suggestedQuestions.map((q) => q.id);
    startQuiz({
      subjectId,
      topic: answer.topic ?? topicsFor(grade, subjectId)[0] ?? "Practice",
      grade,
      mode: "practice",
      count: Math.min(3, preset.practiceQuestions),
      questionIds: ids.length ? ids : undefined,
      title: "Practice from Study Compass",
    });
  };

  const suggestedPrompts = notes.slice(0, 2).flatMap((note) => [
    `Explain ${note.topic.toLowerCase()} simply`,
    `Give me a worked example for ${note.topic.toLowerCase()}`,
  ]);

  const changeSubject = (nextSubjectId: string) => {
    setSubjectId(nextSubjectId);
    setAnswer(null);
    setAnswerMode(null);
    setLiveText(null);
    setAiReason("");
    setAiStatus("idle");
  };

  return (
    <div className="page page-assistant">
      <PageHeader
        eyebrow="Study helper"
        title="Ask Study Compass"
        subtitle="Ask about your subject, get a hint, or turn your notes into practice."
        actions={
          <Button variant="ghost" icon="timer" onClick={() => document.getElementById("planner")?.scrollIntoView({ behavior: "smooth" })}>
            Plan study time
          </Button>
        }
      />

      <div className="assistant-layout">
        <div className="assistant-main">
          <Card className="assistant-ask">
            <div className="assistant-subject-row">
              <div className="subject-pills">
                {subjects.map((subject) => (
                  <button
                    key={subject.id}
                    type="button"
                    className={`subject-pill ${subject.id === subjectId ? "is-active" : ""}`}
                    onClick={() => changeSubject(subject.id)}
                  >
                    <span className={`subject-icon subject-${subject.color}`}>
                      <Icon name={subjectIcon(subject)} size={16} />
                    </span>
                    {subject.name}
                  </button>
                ))}
              </div>
              <Badge tone="neutral">{preset.label} material</Badge>
            </div>

            <div className="assistant-modes" role="tablist" aria-label="What do you need?">
              {MODES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={mode === item.value}
                  className={`assistant-mode ${mode === item.value ? "is-active" : ""}`}
                  onClick={() => setMode(item.value)}
                >
                  <Icon name={item.icon} size={16} />
                  {item.label}
                </button>
              ))}
            </div>

            <Field
              label={
                mode === "flashcards"
                  ? "Which notes should I turn into cards?"
                  : mode === "hint"
                    ? "What are you stuck on?"
                    : mode === "example"
                      ? "Which topic needs a worked example?"
                      : "Your question"
              }
              hint={
                mode === "flashcards"
                  ? "I will draft cards from the matching note and two questions. You review and edit before saving."
                  : "Try “Why is 2/3 the same as 8/12?” or “How do I solve 2(x+3)=14?”"
              }
            >
              <textarea
                className="input textarea assistant-textarea"
                rows={3}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder={`Ask about ${SUBJECT_NAMES[subjectId] ?? "your subject"}…`}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                    event.preventDefault();
                    void askWith(question);
                  }
                }}
              />
            </Field>

            <div className="assistant-ask-actions">
              <Button icon={aiStatus === "trying" ? "refresh" : "sparkles"} onClick={() => void askWith(question)} disabled={aiStatus === "trying"}>
                {aiStatus === "trying" ? "Thinking…" : mode === "flashcards" ? "Draft cards" : mode === "hint" ? "Get a hint" : mode === "example" ? "Show example" : "Ask"}
              </Button>
            </div>
            <p className="ask-key-hint"><Icon name="keyboard" size={13} /> Ctrl/⌘ + Enter to send · answers use {preset.label} {SUBJECT_NAMES[subjectId] ?? "notes"}.</p>
          </Card>

          {answer ? (
            <Card className={`assistant-answer ${askedPulse ? "is-fresh" : ""}`}>
              <div className="answer-head">
                <div>
                  <span className="answer-mode">
                    {aiStatus === "live" ? (
                      <Badge tone="good" icon="sparkles">Live AI</Badge>
                    ) : answerMode === "flashcards" ? (
                      <Badge tone="neutral" icon="book-open">Built from your notes</Badge>
                    ) : aiStatus === "trying" ? (
                      <Badge tone="info">Answer ready · checking AI</Badge>
                    ) : (
                      <Badge tone="neutral" icon="brain">Notes helper</Badge>
                    )}
                  </span>
                  <h2>{liveText && !answer.matched ? "Live AI answer" : answer.title}</h2>
                </div>
                {answer.note ? (
                  <span className="answer-source"><Icon name="book-open" size={14} /> {answer.personal ? "Reviewed: " : ""}{answer.note.title}</span>
                ) : null}
              </div>

              {answer.personal && !answer.note ? <PersonalNoteQuote match={answer.personal} /> : null}

              {liveText ? (
                <div className="answer-live">
                  {plainText(liveText)
                    .split(/\n+/)
                    .filter(Boolean)
                    .map((line, index) => <p key={`${index}-${line.slice(0, 24)}`}>{line}</p>)}
                </div>
              ) : (
                <>
                  {answer.paragraphs.map((paragraph) => <p className="answer-paragraph" key={paragraph}>{paragraph}</p>)}
                  {answer.bullets.length ? (
                    <ul className="answer-bullets">
                      {answer.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                    </ul>
                  ) : null}
                </>
              )}

              {answer.personal && answer.note ? <PersonalNoteQuote match={answer.personal} /> : null}

              {liveText && !answer.matched ? (
                <p className="answer-followup">This is outside your reviewed notes, so check it with your teacher. Your notes cover these topics:</p>
              ) : null}
              {answer.confidence === "general" && answer.bullets.length ? (
                <div className="answer-topics">
                  {answer.bullets.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      className="prompt-chip"
                      onClick={() => { setQuestion(`Explain ${topic.toLowerCase()}`); void askWith(`Explain ${topic.toLowerCase()}`, "question"); }}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              ) : null}

              {answer.reason ? (
                <div className="answer-why">
                  <Icon name="lightbulb" size={15} />
                  <p><strong>Why this:</strong> {answer.reason}</p>
                </div>
              ) : null}
              {answer.followUp ? <p className="answer-followup">{answer.followUp}</p> : null}

              {aiStatus === "live" ? <p className="ai-disclaimer"><Icon name="alert" size={14} /> {liveAiDisclaimer()}</p> : null}
              {aiStatus === "offline" && aiReason ? (
                <p className="ai-disclaimer"><Icon name="lock" size={14} /> Using reviewed notes. {aiReason === "no-key" || aiReason === "HTTP 503" ? "No live AI key is configured." : "The local AI service was unavailable."} Your notes and question bank are still the source.</p>
              ) : null}

              {answerMode === "flashcards" && answer.draftCards.length ? (
                <div className="draft-preview">
                  <div className="draft-preview-head">
                    <strong><Icon name="layers" size={16} /> {answer.draftCards.length} draft flashcards</strong>
                    <Button size="sm" variant="secondary" icon="pencil" onClick={openDrafts}>Review &amp; save</Button>
                  </div>
                  <div className="draft-preview-cards">
                    {answer.draftCards.slice(0, 3).map((card) => (
                      <div className="draft-mini" key={card.front}>
                        <span>{card.front}</span>
                        <em>{card.back}</em>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {answer.matched ? (
              <div className="answer-actions">
                <Button icon="play" onClick={startSuggestedQuiz}>Start practice quiz</Button>
                {answerMode !== "flashcards" ? (
                  <Button variant="secondary" icon="layers" onClick={() => void askWith(question || `Turn ${answer.topic ?? "my notes"} into flashcards`, "flashcards")}>
                    Make flashcards
                  </Button>
                ) : null}
                <div className="answer-alt-actions">
                  <button type="button" className="link-btn" onClick={() => void askWith(question || `Give me a hint on ${answer.topic ?? "this topic"}`, "hint")}>
                    <Icon name="lightbulb" size={14} /> Hint
                  </button>
                  <button type="button" className="link-btn" onClick={() => void askWith(question || `Show a worked example for ${answer.topic ?? "this topic"}`, "example")}>
                    <Icon name="book-open" size={14} /> Worked example
                  </button>
                </div>
              </div>
              ) : null}

              <p className="answer-foot">
                <Icon name="lock" size={13} /> {answer.matched ? (answer.personal ? "Built from reviewed notes, your own note and your saved progress." : "Built from reviewed notes and your saved progress.") : answer.personal ? "From your own note, not your reviewed notes." : "Not from your reviewed notes."} Nothing you type is stored.
              </p>
            </Card>
          ) : (
            <Card className="assistant-empty">
              <div className="assistant-empty-art"><Icon name="compass" size={36} /></div>
              <h2>What are you working on?</h2>
              <p>Ask a question, get a hint, or turn your {SUBJECT_NAMES[subjectId] ?? "subject"} notes into flashcards.</p>
              <div className="assistant-empty-actions">
                {suggestedPrompts.slice(0, 2).map((prompt) => (
                  <button key={prompt} type="button" className="prompt-chip" onClick={() => { setQuestion(prompt); void askWith(prompt, "question"); }}>{prompt}</button>
                ))}
                <button
                  type="button"
                  className="prompt-chip"
                  onClick={() => void askWith("Turn my notes into flashcards", "flashcards")}
                >
                  Turn notes into flashcards
                </button>
              </div>
            </Card>
          )}
        </div>

        <aside className="assistant-aside">
          {insight ? (
            <Card className="insight-card">
              <span className="pill pill-accent"><Icon name="target" size={13} /> Why this topic</span>
              <h3>{insight.stat.topic}</h3>
              <p>{insight.reason}</p>
              <div className="insight-meter">
                <span>
                  {insight.stat.attempted
                    ? `${insight.stat.percent}% correct on ${insight.stat.attempted} questions`
                    : "Not tried in this grade yet"}
                </span>
                <ProgressBar value={insight.stat.percent} tone="warn" label="Accuracy on suggested topic" />
              </div>
              <div className="insight-actions">
                <Button
                  size="sm"
                  icon="play"
                  onClick={() =>
                    startQuiz({
                      subjectId: insight.stat.subjectId,
                      topic: insight.stat.topic,
                      grade,
                      mode: "practice",
                    })
                  }
                >
                  Fix this topic
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon="sparkles"
                  onClick={() => {
                    changeSubject(insight.stat.subjectId);
                    setQuestion(`Explain ${insight.stat.topic.toLowerCase()} simply`);
                    void askWith(`Explain ${insight.stat.topic.toLowerCase()} simply`, "question", insight.stat.subjectId);
                  }}
                >
                  Explain it
                </Button>
              </div>
            </Card>
          ) : (
            <Card>
              <h3>Keep the habit</h3>
              <p className="muted-text">No repeated mistakes yet. Practise a topic and I will use your answers to make better suggestions.</p>
            </Card>
          )}

          <details className="assistant-about">
            <summary>
              <span><Icon name="brain" size={17} /> How answers work</span>
              <Icon name="chevron-down" size={15} />
            </summary>
            <ul className="how-list">
              {HOW_IT_WORKS.map((item) => <li key={item}>{item}</li>)}
            </ul>
            <p className="assistant-privacy"><Icon name="lock" size={13} /> Live AI runs through the local server. Your name, email and saved profile are never sent.</p>
            <div className="how-status">
              <span className={`status-dot ${aiStatus === "live" ? "is-live" : ""}`} />
              <span>
                {aiStatus === "live"
                  ? "Live AI answer used. Reviewed notes remain available."
                  : aiStatus === "offline"
                    ? "Live AI is unavailable — using the reviewed notes."
                    : "Ready — live AI when available, reviewed notes always."}
              </span>
            </div>
            <p className="ai-disclaimer"><Icon name="alert" size={14} /> AI can make mistakes. Check important answers against your notes or with your teacher.</p>
          </details>
        </aside>
      </div>

      <section id="planner" className="planner-section">
        <div className="planner-heading">
          <div>
            <span className="page-eyebrow">Plan my study time</span>
            <h2>Turn the next {minutes} minutes into a plan</h2>
            <p>
              Deadlines, tests, priority and weak topics decide the order, and estimated effort sets each block’s length. Change the time or finish a task and the plan recalculates.
            </p>
          </div>
          <Badge tone="accent" icon="sparkles">Rule-based planner</Badge>
        </div>

        <Card className="planner-builder">
          <div className="planner-controls">
            <Field label="How many minutes do you have?" htmlFor="plan-minutes">
              <div className="minutes-control">
                <input
                  id="plan-minutes"
                  type="number"
                  className="input"
                  min={5}
                  max={180}
                  step={5}
                  value={minutes}
                  onChange={(event) => setMinutes(Math.max(5, Math.min(180, Number(event.target.value) || 5)))}
                />
                <div className="minute-chips">
                  {[15, 30, 45, 60].map((value) => (
                    <button key={value} type="button" className={`prompt-chip ${minutes === value ? "is-active" : ""}`} onClick={() => setMinutes(value)}>
                      {value} min
                    </button>
                  ))}
                </div>
              </div>
            </Field>
            <Field label="Subject focus" htmlFor="plan-subject">
              <select id="plan-subject" className="input" value={focusSubject} onChange={(event) => setFocusSubject(event.target.value)}>
                <option value="">Any subject</option>
                {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
              </select>
            </Field>
            <div className="planner-actions">
              <Button icon="sparkles" onClick={() => { setPlanVersion((v) => v + 1); toast("Plan refreshed from your latest work", "success"); }}>
                Make my plan
              </Button>
              <Button variant="ghost" icon="refresh" onClick={() => setPlanVersion((v) => v + 1)}>Recalculate</Button>
            </div>
          </div>

          <div className="plan-summary-row">
            <span><strong>{planned}</strong> of {minutes} minutes planned</span>
            <div className="plan-summary-bar"><ProgressBar value={planned} max={minutes} tone="accent" /></div>
            <span className="muted-text">{plan.length} block{plan.length === 1 ? "" : "s"} · recalculates when work is completed</span>
          </div>

          {plan.length ? (
            <ol className="assistant-plan">
              {plan.map((block) => {
                const subject = subjects.find((s) => s.id === block.subjectId);
                const work = block.workId ? state.work.find((w) => w.id === block.workId) : undefined;
                return (
                  <li key={block.id} className="assistant-plan-block">
                    <span className={`plan-block-icon subject-${subject?.color ?? "indigo"}`}>
                      <Icon name={BLOCK_ICON[block.kind]} size={20} />
                    </span>
                    <div className="plan-block-main">
                      <div className="plan-block-head">
                        <strong>{block.title}</strong>
                        <span className="plan-minutes">{block.minutes} min</span>
                      </div>
                      <div className="plan-block-meta">
                        <span className={`subject-tag subject-${subject?.color ?? "indigo"}`}>{subject?.name ?? "Study"}</span>
                        {work ? <span><Icon name="calendar" size={12} /> {dueLabel(work.due)}</span> : null}
                        {block.topic ? <span className="plan-topic">{block.topic}</span> : null}
                      </div>
                      <p className="plan-why"><Icon name="lightbulb" size={14} /> <strong>Why:</strong> {block.reason}</p>
                    </div>
                    <div className="plan-block-action">
                      {work && !work.done ? (
                        <Button size="sm" variant="secondary" icon="check" onClick={() => toggleWork(work.id, true)}>Done</Button>
                      ) : block.kind === "flashcards" ? (
                        <Button size="sm" variant="secondary" icon="layers" onClick={() => navigate(`/learning?subject=${block.subjectId}&tab=flashcards`)}>Open</Button>
                      ) : block.kind === "practice" && block.topic ? (
                        <Button
                          size="sm"
                          icon="play"
                          onClick={() => startQuiz({ subjectId: block.subjectId, topic: block.topic!, grade, mode: "practice" })}
                        >
                          Start
                        </Button>
                      ) : (
                        <Badge tone="neutral">{work?.done ? "Done" : "Next up"}</Badge>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <EmptyState
              icon="timer"
              title="Add a few minutes"
              body="Choose at least five minutes and the planner will find one useful thing to do."
            />
          )}

          <p className="planner-foot">
            <Icon name="lock" size={13} /> Everything is calculated in your browser. The plan updates automatically when you mark something done or change the available time.
          </p>
        </Card>
      </section>

      <Modal
        open={draftOpen}
        onClose={() => setDraftOpen(false)}
        title="Review your draft flashcards"
        subtitle="Edit the wording, remove anything unhelpful, then choose where to save them."
        icon="layers"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDraftOpen(false)}>Cancel</Button>
            <Button icon="check" onClick={saveDrafts}>Save cards</Button>
          </>
        }
      >
        <div className="form">
          <div className="draft-editor">
            {drafts.map((card, index) => (
              <div className="draft-editor-row" key={index}>
                <span className="deck-editor-num">{index + 1}</span>
                <div className="deck-editor-fields">
                  <label>
                    <span>Front</span>
                    <input
                      className="input"
                      value={card.front}
                      onChange={(event) => setDrafts((prev) => prev.map((c, i) => (i === index ? { ...c, front: event.target.value } : c)))}
                    />
                  </label>
                  <label>
                    <span>Back</span>
                    <textarea
                      className="input textarea"
                      rows={2}
                      value={card.back}
                      onChange={(event) => setDrafts((prev) => prev.map((c, i) => (i === index ? { ...c, back: event.target.value } : c)))}
                    />
                  </label>
                </div>
                <IconButton icon="trash" label="Remove draft card" size="sm" variant="danger" onClick={() => setDrafts((prev) => prev.filter((_, i) => i !== index))} />
              </div>
            ))}
          </div>
          <Button size="sm" variant="secondary" icon="plus" onClick={() => setDrafts((prev) => [...prev, { front: "", back: "" }])}>Add another card</Button>

          <div className="field-row">
            <Field label="Save to">
              <select className="input" value={draftDeckId} onChange={(event) => setDraftDeckId(event.target.value)}>
                <option value="new">New deck</option>
                {subjectDecks.map((deck) => <option key={deck.id} value={deck.id}>{deck.name}</option>)}
              </select>
            </Field>
            {draftDeckId === "new" ? (
              <Field label="New deck name">
                <input className="input" value={draftDeckName} onChange={(event) => setDraftDeckName(event.target.value)} maxLength={60} />
              </Field>
            ) : null}
          </div>
          {draftError ? <p className="form-error" role="alert">{draftError}</p> : null}
        </div>
      </Modal>
    </div>
  );
}

/** A quote from the student's own note. These notes are not reviewed, so the label says so. */
function PersonalNoteQuote({ match }: { match: PersonalMatch }) {
  return (
    <div className="answer-personal">
      <p className="answer-personal-label">
        <Icon name="pencil" size={14} /> From your own note “{match.note.title}” (not checked by a teacher)
      </p>
      <blockquote>
        {match.quote.map((line) => <p key={line}>{line}</p>)}
      </blockquote>
    </div>
  );
}
