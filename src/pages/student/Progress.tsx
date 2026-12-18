import { useEffect, useRef, useState } from "react";
import { useStore } from "../../state/store";
import { useQuiz } from "../../state/quiz";
import { PageHeader, Card, Button, Badge, ProgressBar, BarChart, StatTile, EmptyState, Field } from "../../components/ui";
import { Icon } from "../../components/Icon";
import { navigate } from "../../app/router";
import { gradePreset } from "../../lib/grade";
import { playSound } from "../../lib/sound";
import {
  bestPointStreak, pointStreak, pointWeek, subjectAccuracy, todayPointLog, todayPointTotal,
  topicStats, weeklyMinutes, PASS_MARK, POINT_VALUES,
} from "../../lib/scoring";
import {
  formatDate, formatDateTime, humanDuration, isThisWeek, relativeTime, scoreTone, studyStreak, weekdayShort,
} from "../../lib/date";
import type { Grade } from "../../types";

export function ProgressPage() {
  const { activeProfile, state, addSession, toast } = useStore();
  const { startQuiz } = useQuiz();
  const student = activeProfile;
  if (!student) return null;
  const grade = (student.grade ?? 7) as Grade;
  const preset = gradePreset(grade);
  const attempts = state.attempts.filter((a) => a.studentId === student.id);
  const mine = state.work.filter((w) => w.studentId === student.id || w.studentId === null);
  const weekly = weeklyMinutes(state, student.id);
  const totalMinutes = weekly.reduce((sum, day) => sum + day.minutes, 0);
  const completedWeek = mine.filter((w) => w.done && w.completedAt && isThisWeek(w.completedAt)).length;
  const latest = attempts.slice().sort((a, b) => +new Date(b.date) - +new Date(a.date))[0];
  const streak = studyStreak([
    ...state.sessions.filter((s) => s.studentId === student.id).map((s) => s.date),
    ...attempts.map((a) => a.date),
    ...state.activity.filter((a) => a.studentId === student.id).map((a) => a.at),
  ]);
  const reviewedCards = state.decks
    .filter((d) => d.studentId === student.id)
    .flatMap((d) => d.cards)
    .filter((c) => c.lastReviewed);
  const pointsLog = state.pointsLog.filter((entry) => entry.studentId === student.id);
  const todayLog = todayPointLog(pointsLog, student.id);
  const todayPoints = todayPointTotal(pointsLog, student.id);
  const dailyGoal = student.settings.dailyGoal ?? 20;
  const pointStreakValue = pointStreak(pointsLog, student.id);
  const bestStreak = bestPointStreak(pointsLog, student.id);
  const pointDays = pointWeek(pointsLog, student.id);
  const weekPoints = pointDays.reduce((sum, day) => sum + day.points, 0);
  const topics = topicStats(attempts);
  const recentActivity = state.activity.filter((a) => a.studentId === student.id).slice(0, 8);
  const completedWork = mine
    .filter((w) => w.done)
    .sort((a, b) => +new Date(b.completedAt ?? b.due) - +new Date(a.completedAt ?? a.due))
    .slice(0, 6);
  const subjectMinutes = state.subjects.map((subject) => ({
    subject,
    minutes: state.sessions
      .filter((s) => s.studentId === student.id && s.subjectId === subject.id)
      .reduce((sum, s) => sum + s.minutes, 0),
    accuracy: subjectAccuracy(attempts, subject.id),
  }));
  const maxSubjectMinutes = Math.max(...subjectMinutes.map((s) => s.minutes), 1);
  const deckStats = state.decks
    .filter((d) => d.studentId === student.id)
    .map((deck) => ({
      deck,
      reviewed: deck.cards.reduce((sum, card) => sum + card.reviews, 0),
      toReview: deck.cards.filter((c) => c.status === "review").length,
      lastReviewed: deck.cards
        .map((c) => c.lastReviewed)
        .filter(Boolean)
        .sort()
        .pop(),
    }));

  return (
    <div className="page">
      <PageHeader
        eyebrow="Your momentum"
        title="My Progress"
        subtitle="Completed work, quiz scores and study habits, calculated from your saved activity."
        actions={
          <>
            <Button variant="secondary" icon="timer" onClick={() => document.getElementById("focus-mode")?.scrollIntoView({ behavior: "smooth" })}>Focus Mode</Button>
            <Button icon="trophy" onClick={() => navigate("/grades")}>Grade Tracker</Button>
          </>
        }
      />

      <div className="stat-grid">
        <StatTile icon="check-square" tone="good" label="Tasks completed" value={completedWeek} hint="this week" />
        <StatTile icon="clipboard" tone="accent" label="Latest quiz score" value={latest ? `${latest.percent}%` : "—"} hint={latest ? latest.topic : "No attempts yet"} />
        <StatTile icon="timer" tone="amber" label="Study time" value={humanDuration(totalMinutes)} hint="last 7 days" />
        <StatTile icon="flame" tone="pink" label="Study streak" value={`${streak} day${streak === 1 ? "" : "s"}`} hint="in a row" />
      </div>

      <Card
        title="Daily points & streak"
        subtitle="Points from checking in, finishing work, quizzes, flashcards, notes and focus sessions."
        action={<Button size="sm" variant="ghost" onClick={() => navigate("/settings")}>Change daily goal</Button>}
        className="daily-detail-card"
      >
        <div className="daily-detail-grid">
          <div className="daily-detail-main">
            <span className="mini-stat-label">Today</span>
            <strong>{todayPoints}<em>/{dailyGoal} pts</em></strong>
            <ProgressBar value={Math.min(todayPoints, dailyGoal)} max={dailyGoal} tone={todayPoints >= dailyGoal ? "good" : "accent"} label="Today's daily points" />
          </div>
          <div className="daily-detail-stat">
            <span className="mini-stat-label">Current streak</span>
            <strong>{pointStreakValue} day{pointStreakValue === 1 ? "" : "s"}</strong>
            <span>{pointStreakValue ? "Keep it alive" : "Open the app tomorrow to start"}</span>
          </div>
          <div className="daily-detail-stat">
            <span className="mini-stat-label">Best streak</span>
            <strong>{bestStreak} day{bestStreak === 1 ? "" : "s"}</strong>
            <span>Your record so far</span>
          </div>
          <div className="daily-detail-stat">
            <span className="mini-stat-label">This week</span>
            <strong>{weekPoints} pts</strong>
            <span>{pointDays.filter((day) => day.points > 0).length} active days</span>
          </div>
        </div>
        <div className="daily-detail-body">
          <BarChart
            data={pointDays.map((day) => ({ label: weekdayShort(day.date), value: day.points }))}
            unit="pts"
            label="Daily points over the last seven days"
            highlightLast
            height={120}
          />
          <div className="daily-breakdown">
            <h4>Today's points</h4>
            {todayLog?.entries.length ? (
              <ul className="points-entry-list">
                {todayLog.entries.slice().reverse().map((entry) => (
                  <li key={entry.id}>
                    <span>{entry.label}</span>
                    <strong>+{entry.points}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted-text">Complete a task or quiz to earn your first points today.</p>
            )}
            <p className="points-legend">
              Check-in +{POINT_VALUES.checkIn} · Task +{POINT_VALUES.task} · Quiz +{POINT_VALUES.quiz} · Flashcard +{POINT_VALUES.flashcard} · Focus +{POINT_VALUES.focus} · Note +{POINT_VALUES.note}
            </p>
          </div>
        </div>
      </Card>

      <div className="progress-top-grid">
        <Card title="Study time this week" subtitle="Quiz practice and Focus Mode sessions both count." action={<Badge tone="neutral">Total {humanDuration(totalMinutes)}</Badge>}>
          <BarChart
            label="Study minutes over the last seven days"
            data={weekly.map((day) => ({ label: weekdayShort(day.date), value: day.minutes }))}
            highlightLast
            height={170}
            unit="min"
          />
          <div className="week-stats">
            <span><strong>{weekly.filter((d) => d.minutes > 0).length}</strong> active days</span>
            <span><strong>{reviewedCards.length}</strong> cards reviewed</span>
            <span><strong>{completedWeek}</strong> tasks done</span>
          </div>
        </Card>

        <Card title="Recent activity" action={<span className="muted-text">{preset.label}</span>}>
          {recentActivity.length ? (
            <ul className="activity-list">
              {recentActivity.slice(0, 6).map((entry) => (
                <li key={entry.id}>
                  <span className={`activity-icon activity-${entry.type}`}>
                    <Icon
                      name={entry.type === "task" ? "check" : entry.type === "quiz" ? "clipboard" : entry.type === "flashcard" ? "layers" : entry.type === "focus" ? "timer" : "book"}
                      size={15}
                    />
                  </span>
                  <div>
                    <strong>{entry.text}</strong>
                    <span>{relativeTime(entry.at)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">Your activity will appear here after you complete something.</p>
          )}
        </Card>
      </div>

      <div className="progress-mid-grid">
        <Card title="Topic progress" subtitle="Accuracy across every quiz attempt, weakest first.">
          {topics.length ? (
            <ul className="topic-progress-list">
              {topics.map((topic) => {
                const tone = scoreTone(topic.percent);
                return (
                  <li key={`${topic.grade}-${topic.subjectId}-${topic.topic}`}>
                    <div className="topic-progress-head">
                      <div>
                        <strong>{topic.topic}</strong>
                        <span>{state.subjects.find((s) => s.id === topic.subjectId)?.name ?? topic.subjectId} · Grade {topic.grade}</span>
                      </div>
                      <Badge tone={tone === "good" ? "good" : tone === "warn" ? "warn" : "bad"}>{topic.percent}%</Badge>
                    </div>
                    <div className="topic-progress-body">
                      <ProgressBar value={topic.percent} tone={tone === "good" ? "good" : tone === "warn" ? "warn" : "bad"} label={`${topic.topic} accuracy`} />
                      <span>{topic.correct}/{topic.attempted} correct</span>
                      <Button
                        size="sm"
                        variant={topic.percent < PASS_MARK ? "primary" : "secondary"}
                        onClick={() => startQuiz({ subjectId: topic.subjectId, topic: topic.topic, grade: topic.grade as Grade, mode: "practice" })}
                      >
                        Practise
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon="chart" title="No quiz attempts yet" body="Try a practice quiz in My Learning and topic progress will appear here." action={<Button onClick={() => navigate("/learning?tab=quizzes")}>Open practice</Button>} />
          )}
        </Card>

        <Card title="Flashcard review history" subtitle="Every card review is saved by deck.">
          {deckStats.length ? (
            <ul className="deck-history-list">
              {deckStats.map(({ deck, reviewed, toReview, lastReviewed }) => (
                <li key={deck.id}>
                  <span className="activity-icon activity-flashcard"><Icon name="layers" size={15} /></span>
                  <div>
                    <strong>{deck.name}</strong>
                    <span>{deck.cards.length} cards · {reviewed} reviews</span>
                    {lastReviewed ? <em>Last reviewed {relativeTime(lastReviewed)}</em> : <em>Not reviewed yet</em>}
                  </div>
                  <Badge tone={toReview ? "warn" : "good"}>{toReview ? `${toReview} to review` : "All clear"}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">No flashcard decks yet. Create one in My Learning.</p>
          )}
          <Button size="sm" variant="secondary" full icon="layers" onClick={() => navigate("/learning?tab=flashcards")}>Open flashcards</Button>
        </Card>
      </div>

      <div className="progress-bottom-grid">
        <Card title="Time by subject" subtitle="All saved sessions, including Focus Mode.">
          <ul className="subject-time-list">
            {subjectMinutes.map(({ subject, minutes, accuracy }) => (
              <li key={subject.id}>
                <span className={`subject-icon subject-${subject.color}`}><Icon name="book" size={16} /></span>
                <div className="subject-time-copy">
                  <div>
                    <strong>{subject.name}</strong>
                    <span>{humanDuration(minutes)} · {accuracy !== null ? `${accuracy}% quiz average` : "No quizzes yet"}</span>
                  </div>
                  <div className="subject-time-bar"><ProgressBar value={minutes} max={maxSubjectMinutes} tone="accent" label={`${subject.name} study time`} /></div>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Completed work" action={<Button size="sm" variant="ghost" onClick={() => navigate("/work")}>Open My Work</Button>}>
          {completedWork.length ? (
            <ul className="completed-list">
              {completedWork.map((item) => (
                <li key={item.id}>
                  <span className="completed-check"><Icon name="check" size={13} /></span>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.completedAt ? `Completed ${relativeTime(item.completedAt)}` : formatDate(item.due)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">Nothing completed yet. Tick off one task to start your history.</p>
          )}
        </Card>
      </div>

      <FocusMode
        subjects={state.subjects}
        onSave={(subjectId, minutes) => addSession({ subjectId, minutes })}
        sessions={state.sessions.filter((s) => s.studentId === student.id).slice(0, 5)}
        toast={toast}
      />
    </div>
  );
}

function FocusMode({
  subjects,
  onSave,
  sessions,
  toast,
}: {
  subjects: ReturnType<typeof useStore>["state"]["subjects"];
  onSave: (subjectId: string, minutes: number) => void;
  sessions: ReturnType<typeof useStore>["state"]["sessions"];
  toast: (message: string, tone?: "info" | "success" | "warn") => void;
}) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "math");
  const [duration, setDuration] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const savedRef = useRef(false);

  useEffect(() => {
    setRemaining(duration * 60);
    setRunning(false);
    savedRef.current = false;
  }, [duration]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemaining((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (remaining !== 0 || !running) return;
    setRunning(false);
    if (!savedRef.current) {
      savedRef.current = true;
      onSave(subjectId, duration);
      toast(`Focus session saved · ${duration} min`, "success");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, running]);

  const elapsedSeconds = duration * 60 - remaining;
  const progress = Math.round((elapsedSeconds / (duration * 60)) * 100);
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");

  const start = () => {
    if (remaining === 0) {
      setRemaining(duration * 60);
      savedRef.current = false;
    }
    playSound("focusStart");
    setRunning(true);
  };

  const pause = () => {
    playSound("focusPause");
    setRunning(false);
  };

  const finish = () => {
    if (savedRef.current) return;
    const minutes = Math.max(1, Math.round(elapsedSeconds / 60));
    if (elapsedSeconds < 5) {
      toast("Study for a few seconds first, then save.", "warn");
      return;
    }
    savedRef.current = true;
    setRunning(false);
    onSave(subjectId, minutes);
    toast(`Focus session saved · ${minutes} min`, "success");
    setRemaining(duration * 60);
  };

  const reset = () => {
    setRunning(false);
    setRemaining(duration * 60);
    savedRef.current = false;
  };

  return (
    <div id="focus-mode">
      <Card
        title={<span className="work-group-title"><Icon name="timer" size={19} /> Focus Mode</span>}
        subtitle="A quiet timer that records your study session in Progress."
        className="focus-card"
      >
        <div className="focus-layout">
          <div className="focus-timer">
            <div className="focus-clock" role="timer" aria-live="off" aria-label={`${mm} minutes ${ss} seconds remaining`}>
              {mm}:{ss}
            </div>
            <ProgressBar value={progress} tone="accent" label="Focus timer progress" />
            <div className="focus-controls">
              {running ? (
                <Button variant="secondary" icon="timer" onClick={pause}>Pause</Button>
              ) : (
                <Button icon="play" onClick={start}>Start</Button>
              )}
              <Button variant="secondary" icon="check" onClick={finish} disabled={elapsedSeconds < 5}>End &amp; save</Button>
              <Button variant="ghost" icon="refresh" onClick={reset}>Reset</Button>
            </div>
            <div className="focus-presets">
              {[10, 25, 45].map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`prompt-chip ${duration === value ? "is-active" : ""}`}
                  onClick={() => setDuration(value)}
                  disabled={running}
                >
                  {value} min
                </button>
              ))}
            </div>
            <p className="field-hint">End &amp; save records the time you actually studied, even if you stop early.</p>
          </div>

          <div className="focus-side">
            <Field label="Subject" htmlFor="focus-subject">
              <select id="focus-subject" className="input" value={subjectId} onChange={(event) => setSubjectId(event.target.value)} disabled={running}>
                {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
              </select>
            </Field>
            <h4>Recent sessions</h4>
            {sessions.length ? (
              <ul className="focus-session-list">
                {sessions.map((session) => (
                  <li key={session.id}>
                    <span>{humanDuration(session.minutes)}</span>
                    <em>{subjects.find((s) => s.id === session.subjectId)?.name ?? "Study"} · {formatDateTime(session.date)}</em>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted-text">No sessions yet. Your first focus session will appear here.</p>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
