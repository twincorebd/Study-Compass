import { useMemo, useState } from "react";
import { useStore } from "../../state/store";
import { useQuiz } from "../../state/quiz";
import { PageHeader, Card, Button, Badge, ProgressBar, BarChart, EmptyState, Modal } from "../../components/ui";
import { Icon } from "../../components/Icon";
import { navigate } from "../../app/router";
import { HowItWorksCard } from "../../components/HowItWorks";
import { DemoVideo, DEMO_LENGTH } from "../../components/DemoVideo";
import { gradePreset } from "../../lib/grade";
import { buildStudyPlan } from "../../lib/planner";
import { weaknessInsight } from "../../lib/assistant";
import {
  buildLeaderboard,
  isPass,
  overdueWork,
  pointStreak,
  pointWeek,
  studentWork,
  subjectStats,
  todayPointTotal,
  upcomingTests,
  weakTopics,
  weeklyMinutes,
  PASS_MARK,
} from "../../lib/scoring";
import {
  daysUntil,
  dueLabel,
  formatDate,
  formatTime,
  humanDuration,
  isThisWeek,
  relativeTime,
  studyStreak,
  weekdayShort,
} from "../../lib/date";
import type { Grade, SubjectIcon } from "../../types";

const SUBJECT_ICON: Record<string, SubjectIcon> = {
  math: "calculator",
  science: "flask",
  english: "book",
};

export function StudentHome() {
  const { activeProfile, activeStudent, state, toggleWork, updateProfile } = useStore();
  const { startQuiz } = useQuiz();
  const [demoOpen, setDemoOpen] = useState(false);
  const student = activeProfile?.role === "student" ? activeProfile : activeStudent;
  const grade = (student?.grade ?? 7) as Grade;
  const preset = gradePreset(grade);
  const profile = student!;

  const mine = useMemo(() => studentWork(state.work, profile.id), [state.work, profile.id]);
  const attempts = useMemo(
    () => state.attempts.filter((a) => a.studentId === profile.id),
    [state.attempts, profile.id],
  );
  const decks = useMemo(() => state.decks.filter((d) => d.studentId === profile.id), [state.decks, profile.id]);
  const weak = useMemo(() => weakTopics(attempts, 4), [attempts]);
  const insight = useMemo(() => weaknessInsight(attempts, grade, decks), [attempts, grade, decks]);
  const weekly = useMemo(() => weeklyMinutes(state, profile.id), [state, profile.id]);
  const leaderboard = useMemo(
    () => buildLeaderboard(profile, attempts, state.peers),
    [profile, attempts, state.peers],
  );
  const subjects = state.subjects;
  const subjectCards = useMemo(() => subjectStats(subjects, mine, attempts), [subjects, mine, attempts]);

  const plan = useMemo(
    () =>
      buildStudyPlan({
        minutes: 30,
        work: state.work,
        subjects,
        weak,
        decks,
        studentId: profile.id,
        grade,
        subjectId: null,
        maxBlockMinutes: preset.simpler ? 10 : undefined,
      }),
    [state.work, subjects, weak, decks, profile.id, grade, preset.simpler],
  );

  const openWork = mine.filter((w) => !w.done);
  const tests = upcomingTests(state.work, profile.id, 5);
  const nextTest = tests[0];
  const upcomingHomework = openWork.filter((w) => w.kind === "homework" && daysUntil(w.due) >= 0);
  const nextHomework =
    upcomingHomework.sort((a, b) => +new Date(a.due) - +new Date(b.due))[0] ??
    openWork.filter((w) => w.kind === "homework").sort((a, b) => +new Date(a.due) - +new Date(b.due))[0];
  const overdue = overdueWork(state.work, profile.id);
  const totalWeek = weekly.reduce((sum, day) => sum + day.minutes, 0);
  const daysStudied = weekly.filter((day) => day.minutes >= 10).length;
  const completedWeek = mine.filter((w) => w.done && w.completedAt && isThisWeek(w.completedAt)).length;
  const latestAttempt = attempts.slice().sort((a, b) => +new Date(b.date) - +new Date(a.date))[0];
  const streak = studyStreak([
    ...state.sessions.filter((s) => s.studentId === profile.id).map((s) => s.date),
    ...state.activity.filter((a) => a.studentId === profile.id).map((a) => a.at),
  ]);
  const recent = state.activity.filter((a) => a.studentId === profile.id).slice(0, 5);
  const pointsLog = state.pointsLog.filter((entry) => entry.studentId === profile.id);
  const todayPoints = todayPointTotal(pointsLog, profile.id);
  const dailyGoal = profile.settings.dailyGoal ?? 20;
  const pointStreakValue = pointStreak(pointsLog, profile.id);
  const pointDays = pointWeek(pointsLog, profile.id);
  const weekPoints = pointDays.reduce((sum, day) => sum + day.points, 0);
  const examDays = profile.exam ? daysUntil(profile.exam.date) : null;
  const assessments = state.assessments.filter((a) => a.studentId === profile.id);
  const gradeAverage = assessments.length
    ? Math.round(
        assessments
          .filter((a) => a.score !== null)
          .reduce((sum, a) => sum + (a.score ?? 0), 0) /
          Math.max(1, assessments.filter((a) => a.score !== null).length),
      )
    : null;

  const gradeChips = (
    <span className="grade-preset-chip">
      <Icon name="graduation" size={14} /> {preset.label}
    </span>
  );

  const showCard = (key: string) => profile.settings.homeCards[key] !== false;

  const startPractice = () => {
    if (!insight) return;
    startQuiz({
      subjectId: insight.stat.subjectId,
      topic: insight.stat.topic,
      grade,
      mode: "practice",
      count: Math.min(3, preset.practiceQuestions),
    });
  };

  const startBlockQuiz = (subjectId: string, topic?: string) => {
    if (!topic) return;
    startQuiz({ subjectId, topic, grade, mode: "practice" });
  };

  const planRows = plan.slice(0, 3).map((block) => {
    const work = block.workId ? mine.find((w) => w.id === block.workId) : undefined;
    return { block, work, done: work?.done ?? false };
  });

  return (
    <div className={`page page-home grade-${grade}`}>
      <PageHeader
        eyebrow={preset.simpler ? "Your study space" : grade === 10 ? "Exam season" : "Your study space"}
        title={grade === 5 ? `Hi ${profile.firstName}!` : grade === 7 ? `${preset.homeTitle}, ${profile.firstName}` : preset.homeTitle}
        subtitle={preset.homeSubtitle}
        actions={
          <>
            {gradeChips}
            {activeProfile?.guideSeen ? (
              <Button variant="secondary" icon="play" onClick={() => setDemoOpen(true)}>
                Watch demo
              </Button>
            ) : null}
            <Button
              variant="secondary"
              icon="sparkles"
              onClick={() => navigate("/assistant")}
            >
              Ask Study Compass
            </Button>
            <Button icon="play" onClick={() => navigate("/assistant?minutes=30")}>
              Plan 30 minutes
            </Button>
          </>
        }
      />

      <Modal open={demoOpen} onClose={() => setDemoOpen(false)} title="Study Compass demo" subtitle={`A ${DEMO_LENGTH} tour of the app. Use the chapters to jump to a step.`} size="xl" icon="play">
        {demoOpen ? <DemoVideo autoPlay /> : null}
      </Modal>

      {activeProfile?.role === "student" && !activeProfile.guideSeen ? (
        <HowItWorksCard onDismiss={() => updateProfile({ guideSeen: true })} />
      ) : null}

      {preset.simpler ? (
        <section className="grade5-banner">
          <div>
            <h2>Good to study! <span aria-hidden="true">🚀</span></h2>
            <p>Stay on track and build good habits. Small steps every day make a big difference.</p>
            {overdue.length ? (
              <Badge tone="warn" icon="alert">{overdue.length} thing{overdue.length === 1 ? "" : "s"} needs finishing</Badge>
            ) : (
              <Badge tone="good" icon="check">You are up to date</Badge>
            )}
          </div>
          <div className="grade5-books" aria-hidden="true">
            <span className="book book-a" />
            <span className="book book-b" />
            <span className="book book-c" />
            <Icon name="sparkles" size={26} className="book-spark" />
          </div>
        </section>
      ) : null}

      {preset.simpler ? (
        <div className="grade5-coming">
          <Card title="Coming up" className="coming-card">
            {nextTest ? (
              <div className="coming-row">
                <span className="spotlight-icon"><Icon name="calendar" size={20} /></span>
                <div>
                  <strong>{nextTest.title}</strong>
                  <span>{formatDate(nextTest.due)} · {dueLabel(nextTest.due)}</span>
                </div>
                <Badge tone="bad">Test</Badge>
              </div>
            ) : null}
            {nextHomework ? (
              <div className="coming-row">
                <span className="spotlight-icon"><Icon name="book" size={20} /></span>
                <div>
                  <strong>{nextHomework.title}</strong>
                  <span>{formatDate(nextHomework.due)} · {dueLabel(nextHomework.due)}</span>
                </div>
                <Badge tone="warn">Homework</Badge>
              </div>
            ) : null}
            {!nextTest && !nextHomework ? <p className="muted-text">Nothing due right now. Great work!</p> : null}
          </Card>
        </div>
      ) : null}

      {preset.showQuickTiles ? (
        <div className="quick-tiles">
          {[
            { label: "Subjects", icon: "book" as const, path: "/subjects", tone: "mint" },
            { label: "My Work", icon: "check-square" as const, path: "/work", tone: "peach" },
            { label: "Learning", icon: "play" as const, path: "/learning", tone: "mint" },
            { label: "Progress", icon: "chart" as const, path: "/progress", tone: "sun" },
          ].map((tile) => (
            <button key={tile.label} type="button" className={`quick-tile tile-${tile.tone}`} onClick={() => navigate(tile.path)}>
              <span className="quick-tile-icon"><Icon name={tile.icon} size={26} /></span>
              <strong>{tile.label}</strong>
              <Icon name="chevron-right" size={18} className="quick-tile-arrow" />
            </button>
          ))}
        </div>
      ) : null}

      {preset.showExamCountdown && profile.exam ? (
        <div className="exam-grid">
          <section className="exam-hero">
            <div className="exam-hero-top">
              <span className="pill pill-on-dark"><Icon name="calendar" size={14} /> {profile.exam.name}</span>
              <span className="exam-sub">Every day counts</span>
            </div>
            <div className="exam-count">
              <strong>{Math.max(0, examDays ?? 0)}</strong>
              <span>days<br />to go</span>
            </div>
            <p>{formatDate(profile.exam.date, { weekday: "long", day: "numeric", month: "long" })} · keep your revision blocks small and regular.</p>
            <Button variant="secondary" size="sm" iconAfter="arrow-right" onClick={() => navigate("/assistant")}>
              Build a revision plan
            </Button>
          </section>
          <Card title="Next exam" className="next-exam-card">
            {nextTest ? (
              <>
                <span className={`subject-tag subject-${subjects.find((s) => s.id === nextTest.subjectId)?.color ?? "indigo"}`}>
                  <Icon name={SUBJECT_ICON[nextTest.subjectId] ?? "book"} size={14} />
                  {subjects.find((s) => s.id === nextTest.subjectId)?.name}
                </span>
                <h3>{nextTest.title}</h3>
                <p className="next-exam-date">{formatDate(nextTest.due, { weekday: "short", day: "numeric", month: "short" })} · {formatTime(nextTest.due)}</p>
                <p className="muted-text">{dueLabel(nextTest.due)} · {nextTest.estimateMin} min prep suggested</p>
                <Button size="sm" icon="play" onClick={() => navigate("/work")}>Prepare</Button>
              </>
            ) : (
              <EmptyState title="No tests scheduled" body="Add one in My Work so your revision plan can use it." />
            )}
          </Card>
        </div>
      ) : null}

      <div className="home-grid">
        <div className="home-main">
          {!preset.simpler && showCard("upcoming") ? (
            <div className="spotlight-row">
              <section className="spotlight spotlight-test">
                <div className="spotlight-head">
                  <span className="spotlight-icon"><Icon name="calendar" size={22} /></span>
                  <span>Upcoming test</span>
                </div>
                {nextTest ? (
                  <>
                    <h3>{nextTest.title}</h3>
                    <p>{formatDate(nextTest.due)} · <strong>{dueLabel(nextTest.due)}</strong></p>
                    <div className="spotlight-foot">
                      <span className="test-countdown">{Math.max(0, daysUntil(nextTest.due))} days</span>
                      <Button variant="secondary" size="sm" onClick={() => navigate("/work")}>Open work</Button>
                    </div>
                  </>
                ) : (
                  <p className="muted-text">No upcoming tests. A good week to get ahead.</p>
                )}
              </section>
              <section className="spotlight spotlight-homework">
                <div className="spotlight-head">
                  <span className="spotlight-icon"><Icon name="book" size={22} /></span>
                  <span>Next homework</span>
                </div>
                {nextHomework ? (
                  <>
                    <h3>{nextHomework.title}</h3>
                    <p>{formatDate(nextHomework.due)} · <strong>{dueLabel(nextHomework.due)}</strong></p>
                    <div className="spotlight-foot">
                      <span className={`priority priority-${nextHomework.priority}`}>{nextHomework.priority}</span>
                      <Button variant="secondary" size="sm" onClick={() => navigate("/work")}>View task</Button>
                    </div>
                  </>
                ) : (
                  <p className="muted-text">All homework finished. Nice work!</p>
                )}
              </section>
            </div>
          ) : null}

          {overdue.length > 0 ? (
            <div className="overdue-strip">
              <Icon name="alert" size={18} />
              <span><strong>{overdue.length} overdue:</strong> {overdue.map((w) => w.title).join(", ")}</span>
              <Button size="sm" variant="secondary" onClick={() => navigate("/work")}>Sort it out</Button>
            </div>
          ) : null}

          {showCard("plan") ? (
          <Card
            title={preset.showExamCountdown ? "Revision plan" : "Today's plan (30 minutes)"}
            subtitle={preset.showExamCountdown ? "Short blocks built from your tests, deadlines and weak topics." : preset.simpler ? "Three little tasks to keep you moving." : "Built from your deadlines, effort and recent mistakes."}
            action={
              <Button size="sm" variant="ghost" iconAfter="arrow-right" onClick={() => navigate("/assistant?minutes=30")}>
                {grade === 10 ? "Full plan" : "Adjust plan"}
              </Button>
            }
            className="plan-card"
          >
            {planRows.length ? (
              <ul className="plan-list">
                {planRows.map(({ block, work, done }) => {
                  const subject = subjects.find((s) => s.id === block.subjectId);
                  return (
                    <li key={block.id} className={`plan-row ${done ? "is-done" : ""} ${preset.simpler ? "plan-row-big" : ""}`}>
                      <button
                        type="button"
                        className={`plan-check ${done ? "is-checked" : ""}`}
                        aria-label={done ? `Mark ${block.title} not done` : `Mark ${block.title} done`}
                        onClick={() => {
                          if (work) toggleWork(work.id, !done);
                          else if (block.kind === "practice" && block.topic) startBlockQuiz(block.subjectId, block.topic);
                          else navigate("/learning");
                        }}
                      >
                        {done ? <Icon name="check" size={14} /> : null}
                      </button>
                      <div className="plan-copy">
                        <div className="plan-title-row">
                          <strong>{block.title}</strong>
                          <span className="plan-minutes">{block.minutes} min</span>
                        </div>
                        <div className="plan-meta">
                          <span className={`subject-tag subject-${subject?.color ?? "indigo"}`}>
                            <Icon name={SUBJECT_ICON[block.subjectId] ?? "book"} size={13} />
                            {subject?.name ?? "Study"}
                          </span>
                          {work ? <span className="plan-due">{dueLabel(work.due)}</span> : null}
                        </div>
                        {!preset.simpler ? <p className="plan-reason">{block.reason}</p> : null}
                      </div>
                      {preset.simpler ? (
                        <Button
                          size="sm"
                          iconAfter="chevron-right"
                          onClick={() => {
                            if (work) navigate("/work");
                            else if (block.topic) startBlockQuiz(block.subjectId, block.topic);
                            else navigate("/learning");
                          }}
                        >
                          Start
                        </Button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                title="Plan is clear"
                body="Nothing urgent is due. Add a revision task or ask Study Compass for a recap."
                action={<Button size="sm" onClick={() => navigate("/work")}>Add work</Button>}
              />
            )}
            {preset.simpler ? <p className="plan-footnote">Each task is about 10 minutes. You can stop after one!</p> : null}
          </Card>
          ) : null}

          {insight && showCard("practice") ? (
            <section className={`practice-card ${preset.simpler ? "practice-card-big" : ""}`}>
              <span className="practice-icon"><Icon name="target" size={24} /></span>
              <div className="practice-copy">
                <div className="practice-head">
                  <span className="pill pill-accent">Recommended practice</span>
                  <Badge tone={insight.stat.percent >= 60 ? "warn" : "bad"}>
                    {insight.stat.attempted ? `${insight.stat.percent}% so far` : "New in this grade"}
                  </Badge>
                </div>
                <h3>{preset.simpler ? `Let's practise ${insight.stat.topic.toLowerCase()}` : `A short fix for ${insight.stat.topic.toLowerCase()}`}</h3>
                <p>{insight.reason}</p>
                <div className="practice-actions">
                  <Button size="sm" icon="play" onClick={startPractice}>
                    {preset.shortQuizLabel} · {Math.min(3, preset.practiceQuestions)} questions
                  </Button>
                  <Button size="sm" variant="secondary" icon="sparkles" onClick={() => navigate(`/assistant?subject=${insight.stat.subjectId}&topic=${encodeURIComponent(insight.stat.topic)}`)}>
                    Explain it first
                  </Button>
                </div>
              </div>
            </section>
          ) : null}

          {preset.showQuickTiles ? null : (
            <Card
              title="Subjects"
              subtitle="Everything you are studying this term."
              action={<Button size="sm" variant="ghost" iconAfter="arrow-right" onClick={() => navigate("/subjects")}>All subjects</Button>}
            >
              <div className="subject-mini-list">
                {subjectCards.map(({ subject, open, average, next }) => (
                  <button key={subject.id} type="button" className="subject-mini" onClick={() => navigate(`/subjects/${subject.id}`)}>
                    <span className={`subject-icon subject-${subject.color}`}>
                      <Icon name={SUBJECT_ICON[subject.id] ?? subject.icon} size={20} />
                    </span>
                    <span className="subject-mini-copy">
                      <strong>{subject.name}</strong>
                      <em>{open} task{open === 1 ? "" : "s"} open {next ? `· next ${formatDate(next.due)}` : ""}</em>
                    </span>
                    {average !== null ? <span className="subject-mini-score">{average}%</span> : null}
                    <Icon name="chevron-right" size={16} />
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>

        <aside className="home-aside">
          {showCard("progress") ? (
            <Card title="Weekly progress" subtitle={`${Math.min(daysStudied, 5)} of 5 study goals`} action={<span className="week-total">{humanDuration(totalWeek)}</span>}>
              <BarChart
                label="Study minutes over the last seven days"
                data={weekly.map((day) => ({ label: weekdayShort(day.date), value: day.minutes }))}
                highlightLast
                height={140}
              />
              <div className="week-stats">
                <span><strong>{completedWeek}</strong> tasks done</span>
                <span><strong>{streak}</strong> day streak</span>
              </div>
            </Card>
          ) : null}

          {showCard("daily") ? (
            <Card
              title="Daily points"
              subtitle={`${todayPoints} of ${dailyGoal} points today`}
              action={<Badge tone={todayPoints >= dailyGoal ? "good" : "accent"}>{todayPoints >= dailyGoal ? "Goal met" : "Keep going"}</Badge>}
              className="daily-points-card"
            >
              <div className="daily-streak-row">
                <span className="daily-flame"><Icon name="flame" size={20} /></span>
                <div>
                  <strong>{pointStreakValue} day{pointStreakValue === 1 ? "" : "s"} in a row</strong>
                  <span>{weekPoints} points this week</span>
                </div>
              </div>
              <ProgressBar
                value={Math.min(todayPoints, dailyGoal)}
                max={dailyGoal}
                tone={todayPoints >= dailyGoal ? "good" : "accent"}
                label={`${todayPoints} of ${dailyGoal} daily points`}
              />
              <div className="daily-week" aria-label="Daily points over the last seven days">
                {pointDays.map((day) => {
                  const max = Math.max(dailyGoal, ...pointDays.map((item) => item.points), 1);
                  return (
                    <div className="daily-week-col" key={day.date.toISOString()} title={`${weekdayShort(day.date)}: ${day.points} points`}>
                      <span className="daily-week-value">{day.points || ""}</span>
                      <span className="daily-week-track">
                        <span className="daily-week-fill" style={{ height: `${Math.max(day.points ? 8 : 2, Math.round((day.points / max) * 100))}%` }} />
                      </span>
                      <span className="daily-week-day">{weekdayShort(day.date)}</span>
                    </div>
                  );
                })}
              </div>
              <Button size="sm" variant="secondary" full onClick={() => navigate("/progress")}>View point history</Button>
            </Card>
          ) : null}

          {showCard("leaderboard") ? (
            <Card title="Leaderboard" subtitle={`Most quizzes passed in ${new Intl.DateTimeFormat("en-GB", { month: "long" }).format(new Date())} · pass mark ${PASS_MARK}%`}>
              <ol className="leaderboard-mini">
                {leaderboard.slice(0, 5).map((row) => (
                  <li key={row.id} className={row.isMe ? "is-me" : ""}>
                    <span className={`lb-rank rank-${row.rank}`}>{row.rank}</span>
                    <span className="lb-avatar">{row.initials}</span>
                    <span className="lb-name">{row.name}</span>
                    <strong>{row.passes}</strong>
                  </li>
                ))}
              </ol>
              {leaderboard.find((row) => row.isMe)!.rank > 5 ? (
                <div className="leaderboard-me">
                  <span>Your position</span>
                  <strong>#{leaderboard.find((row) => row.isMe)!.rank} · {leaderboard.find((row) => row.isMe)!.passes} passed</strong>
                </div>
              ) : null}
              <Button size="sm" variant="secondary" full onClick={() => navigate("/arena")}>Open Arena</Button>
            </Card>
          ) : null}

          <Card title="Recent progress" action={<Button size="sm" variant="ghost" onClick={() => navigate("/progress")}>View all</Button>}>
            {recent.length ? (
              <ul className="activity-list">
                {recent.slice(0, 4).map((entry) => (
                  <li key={entry.id}>
                    <span className={`activity-icon activity-${entry.type}`}>
                      <Icon
                        name={
                          entry.type === "task" ? "check" : entry.type === "quiz" ? "clipboard" : entry.type === "flashcard" ? "layers" : entry.type === "focus" ? "timer" : "book"
                        }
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
              <p className="muted-text">Complete a task or quiz to see it here.</p>
            )}
          </Card>

          {preset.showGradeTracker ? (
            <Card title={preset.simpler ? "How I'm doing" : "Grade snapshot"} action={<Button size="sm" variant="ghost" onClick={() => navigate("/grades")}>Tracker</Button>}>
              <div className="grade-snapshot">
                <div>
                  <strong>{gradeAverage !== null ? `${gradeAverage}%` : "—"}</strong>
                  <span>average across graded work</span>
                </div>
                <Icon name="trophy" size={26} />
              </div>
              <Button size="sm" variant="soft" full iconAfter="arrow-right" onClick={() => navigate("/grades")}>
                Open Grade Tracker
              </Button>
            </Card>
          ) : null}

          <section className="ask-compass-card">
            <span className="ask-compass-icon"><Icon name="sparkles" size={24} /></span>
            <h3>Ask Study Compass</h3>
            <p>Ask about {weak[0]?.topic.toLowerCase() ?? "today's topic"}, get a hint, or turn notes into flashcards.</p>
            <Button size="sm" variant="secondary" full iconAfter="arrow-right" onClick={() => navigate("/assistant")}>
              Open the study assistant
            </Button>
          </section>

          {latestAttempt ? (
            <Card className="latest-quiz-card">
              <span className="latest-quiz-label">Latest quiz</span>
              <div className="latest-quiz-row">
                <strong>{latestAttempt.percent}%</strong>
                <div>
                  <span>{latestAttempt.topic}</span>
                  <em>{formatDate(latestAttempt.date)} · {isPass(latestAttempt) ? "Passed" : `Pass mark ${PASS_MARK}%`}</em>
                </div>
              </div>
              <ProgressBar value={latestAttempt.percent} showValue={false} tone={isPass(latestAttempt) ? "good" : "warn"} label="Latest quiz score" />
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
