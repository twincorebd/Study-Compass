import { useEffect, useRef, useState } from "react";
import { useStore } from "../../state/store";
import { useQuiz } from "../../state/quiz";
import {
  PageHeader, Card, Button, Badge, Modal, Field, EmptyState, IconButton, Segmented, ProgressBar, Toggle,
} from "../../components/ui";
import { Icon } from "../../components/Icon";
import { NoteCard } from "../../components/NoteCard";
import { navigate, useRoute } from "../../app/router";
import { NOTES, questionsFor, SUBJECT_NAMES, topicsFor } from "../../data/curriculum";
import { subjectIcon } from "../../lib/subjects";
import { buildLeaderboard, PASS_MARK, topicStats } from "../../lib/scoring";
import { gradePreset } from "../../lib/grade";
import { formatDate, uid } from "../../lib/date";
import type { Deck, Flashcard, Grade, QuizAttempt } from "../../types";
import { correctAnswerText, isWritten, responseText } from "../../lib/questions";
import { playSound } from "../../lib/sound";

type Tab = "notes" | "flashcards" | "quizzes" | "leaderboard";

const TABS: { value: Tab; label: string; icon: "book-open" | "layers" | "play" | "trophy" }[] = [
  { value: "notes", label: "Notes", icon: "book-open" },
  { value: "flashcards", label: "Flashcards", icon: "layers" },
  { value: "quizzes", label: "Practice quizzes", icon: "play" },
  { value: "leaderboard", label: "Leaderboard", icon: "trophy" },
];

export function LearningPage() {
  const route = useRoute();
  const { activeProfile, activeStudent, state, updateSettings, reviewCard, addDeck, updateDeck, deleteDeck } = useStore();
  const { startQuiz, openPopPreview } = useQuiz();
  const student = activeProfile?.role === "student" ? activeProfile : activeStudent;

  const subjects = state.subjects;
  const initialSubject = route.query.get("subject");
  const [subjectId, setSubjectId] = useState(
    initialSubject && subjects.some((s) => s.id === initialSubject) ? initialSubject : subjects[0]?.id ?? "math",
  );
  const initialTab = route.query.get("tab") as Tab | null;
  const [tab, setTab] = useState<Tab>(
    initialTab && TABS.some((t) => t.value === initialTab) ? initialTab : "notes",
  );
  const [studyDeck, setStudyDeck] = useState<Deck | null>(null);
  const [editorDeck, setEditorDeck] = useState<Deck | "new" | null>(null);
  const [attemptDetail, setAttemptDetail] = useState<QuizAttempt | null>(null);
  const [deleteDeckTarget, setDeleteDeckTarget] = useState<Deck | null>(null);
  const openedDeck = useRef(false);

  useEffect(() => {
    if (openedDeck.current) return;
    const deckId = route.query.get("deck");
    if (!deckId) return;
    const deck = state.decks.find((d) => d.id === deckId);
    if (deck) {
      setStudyDeck(deck);
      openedDeck.current = true;
    }
  }, [route.query, state.decks]);

  useEffect(() => {
    if (studyDeck) {
      const fresh = state.decks.find((d) => d.id === studyDeck.id);
      if (fresh) setStudyDeck(fresh);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.decks]);

  if (!student) return null;
  const grade = (student.grade ?? 7) as Grade;
  const preset = gradePreset(grade);
  const subject = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  const notes = NOTES.filter((n) => n.grade === grade && n.subjectId === subjectId);
  const topics = topicsFor(grade, subjectId);
  const decks = state.decks.filter((d) => d.studentId === student.id && d.subjectId === subjectId);
  const attempts = state.attempts.filter((a) => a.studentId === student.id);
  const subjectAttempts = attempts.filter((a) => a.subjectId === subjectId);
  const leaderboard = buildLeaderboard(student, attempts, state.peers);
  const me = leaderboard.find((row) => row.isMe)!;
  const stats = topicStats(subjectAttempts);
  const hardMode = Boolean(student.settings.hardMode);
  const pop = student.settings.popQuiz;

  const startPractice = (topic: string) => {
    startQuiz({
      subjectId,
      topic,
      grade,
      mode: hardMode ? "hard" : "practice",
      count: preset.practiceQuestions,
    });
  };

  return (
    <div className="page page-learning">
      <PageHeader
        eyebrow="Learn &amp; practise"
        title="My Learning"
        subtitle="Study notes, flashcards and quick practice — adapted to your grade."
        actions={
          <>
            <Button variant="secondary" icon="sparkles" onClick={() => navigate(`/assistant?subject=${subjectId}`)}>Ask Study Compass</Button>
            <Button icon="play" onClick={() => startPractice(topics[0] ?? "Fractions")}>Quick practice</Button>
          </>
        }
      />

      <div className="learning-subject-bar">
        <div className="subject-pills" role="tablist" aria-label="Choose subject">
          {subjects.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === subjectId}
              className={`subject-pill ${item.id === subjectId ? "is-active" : ""}`}
              onClick={() => setSubjectId(item.id)}
            >
              <span className={`subject-icon subject-${item.color}`}>
                <Icon name={subjectIcon(item)} size={17} />
              </span>
              {item.name}
            </button>
          ))}
        </div>
        <div className="learning-tools">
          <span className="grade-preset-chip"><Icon name="graduation" size={14} /> {preset.label}</span>
          <Toggle
            checked={hardMode}
            onChange={(value) => updateSettings({ hardMode: value })}
            label="Hard Mode"
            description={hardMode ? "Harder questions · 20s timer" : "Harder questions + shorter timer"}
          />
        </div>
      </div>

      <div className="section-tabs" role="tablist" aria-label="Learning section">
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            className={`section-tab ${tab === item.value ? "is-active" : ""}`}
            onClick={() => setTab(item.value)}
          >
            <Icon name={item.icon} size={17} />
            {item.label}
            {item.value === "leaderboard" ? <span className="tab-count">#{me.rank}</span> : null}
          </button>
        ))}
      </div>

      {tab === "notes" ? (
        <div className="learning-notes">
          <div className="notes-intro">
            <div>
              <h2>{SUBJECT_NAMES[subjectId] ?? subject?.name} · Grade {grade} notes</h2>
              <p>{preset.simpler ? "Short notes with examples to help you remember." : "Reviewed sample notes, key ideas and worked examples."}</p>
            </div>
            <Badge tone="neutral" icon="check">Team-reviewed content</Badge>
          </div>
          {notes.length ? (
            <div className="note-grid">
              {notes.map((note) => <NoteCard key={note.id} note={note} />)}
            </div>
          ) : (
            <Card>
              <EmptyState
                icon="book-open"
                title="Notes are coming for this subject"
                body="Mathematics, Science and English have sample notes for every grade. You can ask Study Compass to help with your own notes too."
                action={<Button onClick={() => navigate("/assistant")}>Ask Study Compass</Button>}
              />
            </Card>
          )}
          <div className="notes-foot">
            <span><Icon name="lightbulb" size={15} /> Sample questions and explanations live in a reviewed question bank the team can edit.</span>
            <Button size="sm" variant="soft" icon="sparkles" onClick={() => navigate(`/assistant?subject=${subjectId}&mode=flashcards`)}>
              Turn notes into flashcards
            </Button>
          </div>
        </div>
      ) : null}

      {tab === "flashcards" ? (
        <div className="flashcards-layout">
          <Card
            title={`${subject?.name} decks`}
            subtitle="Review again cards are shown first next session."
            action={<Button size="sm" icon="plus" onClick={() => setEditorDeck("new")}>New deck</Button>}
          >
            {decks.length ? (
              <div className="deck-grid">
                {decks.map((deck) => {
                  const reviewCount = deck.cards.filter((c) => c.status === "review").length;
                  const gotCount = deck.cards.filter((c) => c.status === "got").length;
                  return (
                    <article className="deck-card" key={deck.id}>
                      <div className="deck-head">
                        <span className="deck-icon"><Icon name="layers" size={20} /></span>
                        <div>
                          <h3>{deck.name}</h3>
                          <span>{deck.cards.length} cards</span>
                        </div>
                        {reviewCount ? <Badge tone="warn">{reviewCount} to review</Badge> : <Badge tone="good">{gotCount} learned</Badge>}
                      </div>
                      <div className="deck-progress">
                        <ProgressBar
                          value={gotCount}
                          max={Math.max(deck.cards.length, 1)}
                          tone="good"
                          label={`${gotCount} of ${deck.cards.length} cards learned`}
                        />
                        <span>{gotCount}/{deck.cards.length} learned</span>
                      </div>
                      <div className="deck-actions">
                        <Button size="sm" icon="play" onClick={() => setStudyDeck(deck)}>Study</Button>
                        <Button size="sm" variant="secondary" icon="pencil" onClick={() => setEditorDeck(deck)}>Edit</Button>
                        <IconButton icon="trash" label={`Delete ${deck.name}`} size="sm" variant="danger" onClick={() => setDeleteDeckTarget(deck)} />
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon="layers"
                title="No flashcards for this subject"
                body="Create a deck with the facts you keep forgetting, or draft one from your notes with Study Compass."
                action={
                  <div className="inline-actions">
                    <Button icon="plus" onClick={() => setEditorDeck("new")}>Create a deck</Button>
                    <Button variant="secondary" icon="sparkles" onClick={() => navigate(`/assistant?subject=${subjectId}&mode=flashcards`)}>Draft from notes</Button>
                  </div>
                }
              />
            )}
          </Card>

          <Card title="How flashcard study works">
            <ul className="feature-list">
              <li><Icon name="check" size={15} /> The question appears first; flip to reveal the answer.</li>
              <li><Icon name="keyboard" size={15} /> Keyboard: Space flips, G = got it, R = review again, arrows move.</li>
              <li><Icon name="refresh" size={15} /> Cards marked “Review again” come back first next session.</li>
              <li><Icon name="chart" size={15} /> Reviews are saved in your Progress history.</li>
            </ul>
            <Button
              size="sm"
              variant="secondary"
              full
              icon="sparkles"
              onClick={() => navigate(`/assistant?subject=${subjectId}&mode=flashcards`)}
            >
              Turn notes into draft cards
            </Button>
          </Card>
        </div>
      ) : null}

      {tab === "quizzes" ? (
        <div className="quizzes-layout">
          <div className="quizzes-main">
            <Card
              title="Practice by topic"
              subtitle="Every attempt is saved by subject and topic so you can see what needs more work."
            >
              <div className="topic-grid">
                {topics.map((topic) => {
                  const stat = stats.find((s) => s.topic === topic);
                  return (
                    <div className={`topic-card ${stat && stat.percent < 70 ? "is-weak" : ""}`} key={topic}>
                      <div className="topic-card-head">
                        <strong>{topic}</strong>
                        {stat ? (
                          <Badge tone={stat.percent >= 70 ? "good" : "warn"}>{stat.percent}%</Badge>
                        ) : (
                          <Badge tone="neutral">New</Badge>
                        )}
                      </div>
                      <p>{stat ? `${stat.attempted} questions attempted · ${stat.wrong} missed` : "Not tried yet — start with 3 quick questions."}</p>
                      <Button size="sm" variant={stat && stat.percent < 70 ? "primary" : "secondary"} icon="play" onClick={() => startPractice(topic)}>
                        {stat ? "Practise again" : "Start quiz"}
                      </Button>
                    </div>
                  );
                })}
                {!topics.length ? (
                  <EmptyState
                    icon="play"
                    title="No practice bank for this subject yet"
                    body="Practice questions are available for Mathematics, Science and English. Ask Study Compass for a quiz from your own notes."
                  />
                ) : null}
              </div>
            </Card>

            <Card title="Recent attempts" subtitle="Scores are saved automatically. Open one to review the explanations.">
              {attempts.length ? (
                <ul className="attempt-list">
                  {attempts.slice(0, 8).map((attempt) => (
                    <li key={attempt.id}>
                      <button type="button" className="attempt-row" onClick={() => setAttemptDetail(attempt)}>
                        <span className={`attempt-score ${attempt.percent >= PASS_MARK ? "is-pass" : "is-fail"}`}>{attempt.percent}%</span>
                        <span className="attempt-copy">
                          <strong>{attempt.topic}</strong>
                          <span>{SUBJECT_NAMES[attempt.subjectId] ?? attempt.subjectId} · {formatDate(attempt.date)} · {attempt.mode === "global" ? "Arena" : attempt.mode === "pop" ? "Pop quiz" : attempt.mode === "hard" ? "Hard mode" : "Practice"}</span>
                        </span>
                        <Badge tone={attempt.percent >= PASS_MARK ? "good" : "warn"}>{attempt.score}/{attempt.total}</Badge>
                        <Icon name="chevron-right" size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted-text">No attempts yet. Start a topic quiz above.</p>
              )}
            </Card>
          </div>

          <aside className="quizzes-aside">
            <Card title="Pop quizzes" action={<Badge tone={pop?.enabled ? "good" : "neutral"}>{pop?.enabled ? "On" : "Off"}</Badge>}>
              <p className="muted-text">
                A short quiz can appear while the app is open. It mixes topics you struggle with and topics you have already learned.
              </p>
              <div className="pop-settings-summary">
                <span><Icon name="timer" size={15} /> Every {pop?.frequency === "often" ? "5–10" : pop?.frequency === "rare" ? "45–90" : "20–40"} min</span>
                <span><Icon name="clock" size={15} /> {String(pop?.startHour ?? 16).padStart(2, "0")}:00–{String(pop?.endHour ?? 21).padStart(2, "0")}:00</span>
              </div>
              <Button size="sm" variant="secondary" full icon="sparkles" onClick={openPopPreview}>Preview a pop quiz</Button>
              <Button size="sm" variant="ghost" full onClick={() => navigate("/settings")}>Change frequency &amp; hours</Button>
            </Card>

            <Card title="Hard Mode" action={<Badge tone={hardMode ? "warn" : "neutral"}>{hardMode ? "On" : "Off"}</Badge>}>
              <p className="muted-text">Harder questions and a 20-second timer per question. Still counts once per quiz on the leaderboard.</p>
              <Button size="sm" variant={hardMode ? "soft" : "secondary"} full icon="flame" onClick={() => updateSettings({ hardMode: !hardMode })}>
                {hardMode ? "Turn Hard Mode off" : "Turn Hard Mode on"}
              </Button>
            </Card>

            <Card title="Leaderboard" className="leaderboard-card" action={<span className="rank-pill">#{me.rank}</span>}>
              <p className="muted-text">Distinct quizzes passed this month. Pass mark {PASS_MARK}%.</p>
              <Button size="sm" variant="secondary" full onClick={() => setTab("leaderboard")}>See the full board</Button>
            </Card>
          </aside>
        </div>
      ) : null}

      {tab === "leaderboard" ? (
        <div className="leaderboard-layout">
          <Card
            title={`Class leaderboard · ${new Intl.DateTimeFormat("en-GB", { month: "long" }).format(new Date())}`}
            subtitle={`Each student counts a quiz once per month after scoring ${PASS_MARK}% or more. Fictional classmates only.`}
          >
            <div className="leaderboard-hero">
              <div>
                <span>Your position</span>
                <strong>#{me.rank}</strong>
                <em>{me.passes} quiz{me.passes === 1 ? "" : "zes"} passed</em>
              </div>
              <div className="leaderboard-hero-copy">
                <Icon name="trophy" size={28} />
                <p>
                  Pass a quiz on a topic you have not passed yet this month and your position moves immediately.
                  Repeating the same topic does not add another count.
                </p>
              </div>
            </div>
            <ol className="leaderboard-full">
              {leaderboard.map((row) => (
                <li key={row.id} className={row.isMe ? "is-me" : ""}>
                  <span className={`lb-rank rank-${row.rank}`}>{row.rank}</span>
                  <span className="lb-avatar">{row.initials}</span>
                  <span className="lb-name">{row.name}{row.isMe ? <Badge tone="accent">You</Badge> : null}</span>
                  <span className="lb-bar"><ProgressBar value={Math.min(row.passes, 10)} max={10} tone="accent" /></span>
                  <strong className="lb-count">{row.passes}</strong>
                  <span className="lb-label">passed</span>
                </li>
              ))}
            </ol>
            <div className="leaderboard-foot">
              <span><Icon name="target" size={15} /> Pass mark: {PASS_MARK}%</span>
              <span><Icon name="refresh" size={15} /> Resets on the 1st of each month</span>
              <Button size="sm" icon="play" onClick={() => setTab("quizzes")}>Pass another quiz</Button>
            </div>
          </Card>

          <Card title="How to climb">
            <ul className="feature-list">
              <li><Icon name="target" size={15} /> Pick a topic with no pass this month — the leaderboard only counts distinct quizzes.</li>
              <li><Icon name="brain" size={15} /> Review the note, then try the practice quiz. Explanations appear after each answer.</li>
              <li><Icon name="refresh" size={15} /> Pop quizzes and Hard Mode count too, as long as the score is {PASS_MARK}%+.</li>
            </ul>
            <div className="leaderboard-mini-wrap">
              <h4>Top three</h4>
              <ol className="leaderboard-mini">
                {leaderboard.slice(0, 3).map((row) => (
                  <li key={row.id} className={row.isMe ? "is-me" : ""}>
                    <span className={`lb-rank rank-${row.rank}`}>{row.rank}</span>
                    <span className="lb-avatar">{row.initials}</span>
                    <span className="lb-name">{row.name}</span>
                    <strong>{row.passes}</strong>
                  </li>
                ))}
              </ol>
            </div>
          </Card>
        </div>
      ) : null}

      {/* Deck editor */}
      <DeckEditor
        open={editorDeck !== null}
        deck={editorDeck === "new" ? null : editorDeck}
        subjectId={subjectId}
        onClose={() => setEditorDeck(null)}
        onSave={(name, cards) => {
          if (editorDeck && editorDeck !== "new") {
            updateDeck(editorDeck.id, { name, cards });
          } else {
            addDeck({ subjectId, name, cards });
          }
          setEditorDeck(null);
        }}
      />

      {/* Delete deck */}
      <Modal
        open={Boolean(deleteDeckTarget)}
        onClose={() => setDeleteDeckTarget(null)}
        title="Delete this deck?"
        icon="trash"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteDeckTarget(null)}>Keep deck</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (deleteDeckTarget) deleteDeck(deleteDeckTarget.id);
                setDeleteDeckTarget(null);
              }}
            >
              Delete deck
            </Button>
          </>
        }
      >
        <p>“{deleteDeckTarget?.name}” and its {deleteDeckTarget?.cards.length ?? 0} cards will be removed. Review history stays in Progress.</p>
      </Modal>

      {studyDeck ? (
        <FlashcardStudy
          deck={studyDeck}
          onClose={() => setStudyDeck(null)}
          onReview={(cardId, status) => reviewCard(studyDeck.id, cardId, status)}
        />
      ) : null}

      <AttemptDetail attempt={attemptDetail} onClose={() => setAttemptDetail(null)} />
    </div>
  );
}

/* ------------------------------- Flash study ------------------------------- */
function FlashcardStudy({
  deck,
  onClose,
  onReview,
}: {
  deck: Deck;
  onClose: () => void;
  onReview: (cardId: string, status: "got" | "review") => void;
}) {
  const [queue] = useState(() =>
    [...deck.cards].sort((a, b) => {
      const weight = { review: 0, new: 1, got: 2 } as const;
      return weight[a.status] - weight[b.status];
    }),
  );
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<{ got: number; review: number }>({ got: 0, review: 0 });
  const finished = index >= queue.length;
  const card = queue[index];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (finished) return;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        flipCard();
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setFlipped(false);
        setIndex((value) => Math.min(value + 1, queue.length));
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setFlipped(false);
        setIndex((value) => Math.max(0, value - 1));
      }
      if (flipped && (event.key === "g" || event.key === "G")) {
        answer("got");
      }
      if (flipped && (event.key === "r" || event.key === "R")) {
        answer("review");
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flipped, finished, index, queue.length]);

  function flipCard() {
    playSound("flip");
    setFlipped((value) => !value);
  }

  function answer(status: "got" | "review") {
    if (!card) return;
    playSound(status === "got" ? "cardGot" : "cardAgain");
    if (index + 1 >= queue.length) window.setTimeout(() => playSound("deckDone"), 350);
    onReview(card.id, status);
    setResults((prev) => ({ ...prev, [status]: prev[status] + 1 }));
    setFlipped(false);
    setIndex((value) => value + 1);
  }

  return (
    <div className="study-overlay" role="presentation">
      <div className="study-shell" role="dialog" aria-modal="true" aria-labelledby="study-title">
        <header className="study-head">
          <div>
            <span className="pill">{deck.name}</span>
            <h2 id="study-title">Flashcard review</h2>
          </div>
          <IconButton icon="x" label="Close flashcards" onClick={onClose} />
        </header>

        {!finished && card ? (
          <>
            <div className="study-progress">
              <ProgressBar value={index} max={queue.length} tone="accent" />
              <span>{index + 1} of {queue.length}{card.status === "review" ? " · Review again first" : ""}</span>
            </div>
            <button
              type="button"
              className={`flashcard ${flipped ? "is-flipped" : ""}`}
              onClick={flipCard}
              data-sound="own"
              aria-label={flipped ? "Show question" : "Show answer"}
            >
              <span className="flashcard-label">{flipped ? "Answer" : "Question"}</span>
              <strong>{flipped ? card.back : card.front}</strong>
              {!flipped ? <em>Click or press Space to flip</em> : <em>How well did you know it?</em>}
            </button>
            <div className="study-actions">
              <Button variant="secondary" icon="refresh" onClick={() => answer("review")}>Review again <kbd>R</kbd></Button>
              <Button icon="check" onClick={() => answer("got")}>Got it <kbd>G</kbd></Button>
            </div>
            <div className="study-nav">
              <button type="button" className="link-btn" onClick={() => { setFlipped(false); setIndex(Math.max(0, index - 1)); }} disabled={index === 0}>
                <Icon name="chevron-left" size={14} /> Previous
              </button>
              <button type="button" className="link-btn" onClick={() => { setFlipped(false); setIndex(Math.min(queue.length, index + 1)); }}>
                Skip <Icon name="chevron-right" size={14} />
              </button>
            </div>
          </>
        ) : (
          <div className="study-done">
            <span className="study-done-icon"><Icon name="layers" size={30} /></span>
            <h2>Session complete</h2>
            <p>{results.got} got it · {results.review} to review again</p>
            <p className="muted-text">
              Cards marked “Review again” will be first in your queue next time. Your review history is saved in Progress.
            </p>
            <div className="inline-actions">
              <Button
                icon="refresh"
                onClick={() => {
                  setIndex(0);
                  setFlipped(false);
                  setResults({ got: 0, review: 0 });
                }}
              >
                Revise again
              </Button>
              <Button variant="secondary" onClick={onClose}>Done</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------- Deck editor ------------------------------- */
function DeckEditor({
  open,
  deck,
  subjectId,
  onClose,
  onSave,
}: {
  open: boolean;
  deck: Deck | null;
  subjectId: string;
  onClose: () => void;
  onSave: (name: string, cards: Flashcard[]) => void;
}) {
  const [name, setName] = useState(deck?.name ?? "");
  const [cards, setCards] = useState<Flashcard[]>(deck ? deck.cards : []);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(deck?.name ?? "");
    setCards(deck ? deck.cards : [{ id: uid("card"), front: "", back: "", status: "new", reviews: 0 }]);
    setError("");
  }, [open, deck]);

  const addCardRow = () => {
    setCards((prev) => [...prev, { id: uid("card"), front: "", back: "", status: "new", reviews: 0 }]);
  };

  const save = () => {
    if (!name.trim()) {
      setError("Give your deck a name.");
      return;
    }
    const cleaned = cards.filter((c) => c.front.trim() && c.back.trim());
    if (!cleaned.length) {
      setError("Add at least one card with a question and an answer.");
      return;
    }
    onSave(name.trim(), cleaned.map((c) => ({
      ...c,
      front: c.front.trim(),
      back: c.back.trim(),
      status: deck ? c.status : "new",
      reviews: deck ? c.reviews : 0,
    })));
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={deck ? "Edit deck" : "New flashcard deck"}
      subtitle="Question on the front, answer on the back. Changes save when you are ready."
      icon="layers"
      size="lg"
    >
      <div className="form">
        <Field label="Deck name" htmlFor="deck-name">
          <input
            id="deck-name"
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Fractions & decimals"
            maxLength={60}
          />
        </Field>
        <div className="deck-card-editor">
          <div className="deck-editor-head">
            <span className="field-label">Cards ({cards.length})</span>
            <Button size="sm" variant="secondary" icon="plus" onClick={addCardRow}>Add card</Button>
          </div>
          {cards.map((card, index) => (
            <div className="deck-editor-row" key={card.id}>
              <span className="deck-editor-num">{index + 1}</span>
              <div className="deck-editor-fields">
                <label>
                  <span>Question</span>
                  <input
                    className="input"
                    value={card.front}
                    onChange={(event) =>
                      setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, front: event.target.value } : c)))
                    }
                    placeholder={`What do you want to remember? (${SUBJECT_NAMES[subjectId] ?? "Subject"})`}
                  />
                </label>
                <label>
                  <span>Answer</span>
                  <input
                    className="input"
                    value={card.back}
                    onChange={(event) =>
                      setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, back: event.target.value } : c)))
                    }
                    placeholder="The answer, fact or explanation"
                  />
                </label>
              </div>
              <IconButton
                icon="trash"
                label="Remove card"
                size="sm"
                variant="danger"
                onClick={() => setCards((prev) => prev.filter((c) => c.id !== card.id))}
              />
            </div>
          ))}
        </div>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="modal-form-actions">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button icon="check" onClick={save}>{deck ? "Save deck" : "Create deck"}</Button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------ Attempt detail ------------------------------ */
function AttemptDetail({ attempt, onClose }: { attempt: QuizAttempt | null; onClose: () => void }) {
  const [filter, setFilter] = useState<"all" | "wrong">("all");
  if (!attempt) return null;
  const bank = questionsFor(attempt.grade as Grade, attempt.subjectId);
  const rows = attempt.answers
    .map((answer, index) => ({ answer, question: bank.find((q) => q.id === answer.questionId), index }))
    .filter((row) => filter === "all" || !row.answer.correct);

  return (
    <Modal
      open
      onClose={onClose}
      title={`${attempt.topic} · ${attempt.percent}%`}
      subtitle={`${attempt.score} of ${attempt.total} correct · ${formatDate(attempt.date)} · ${attempt.mode === "global" ? "Arena" : attempt.mode === "pop" ? "Pop quiz" : attempt.mode === "hard" ? "Hard mode" : "Practice"}`}
      icon="clipboard"
      size="lg"
      footer={<Button onClick={onClose}>Close</Button>}
    >
      <Segmented<"all" | "wrong">
        label="Filter answers"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: `All answers (${attempt.answers.length})` },
          { value: "wrong", label: `Only missed (${attempt.answers.filter((a) => !a.correct).length})` },
        ]}
      />
      <ul className="attempt-detail-list">
        {rows.map(({ answer, question, index }) => (
          <li key={`${answer.questionId}-${index}`} className={answer.correct ? "is-good" : "is-bad"}>
            <span className="review-mark">{answer.correct ? <Icon name="check" size={14} /> : <Icon name="x" size={14} />}</span>
            <div>
              <strong>{question?.prompt ?? `Question ${index + 1}`}</strong>
              <p>
                Your answer: {responseText(question, answer)}
                {question ? ` · ${isWritten(question) && (question.points?.length || question.modelAnswer) ? "Model answer" : "Correct"}: ${correctAnswerText(question)}` : ""}
                {answer.possible ? ` (${answer.earned ?? 0} of ${answer.possible} key points)` : ""}
              </p>
              {question ? <p className="review-explanation">{question.explanation}</p> : null}
            </div>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
