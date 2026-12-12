import { useState } from "react";
import { useStore } from "../../state/store";
import {
  PageHeader, Card, Button, Badge, StatTile, ProgressBar, BarChart, EmptyState, Toggle, Callout,
} from "../../components/ui";
import { Icon } from "../../components/Icon";
import { navigate } from "../../app/router";
import { gradePreset } from "../../lib/grade";
import {
  minutesInRange, subjectStats, upcomingTests, weakTopics, weeklyMinutes, PASS_MARK,
} from "../../lib/scoring";
import {
  formatDate, formatDateTime, formatTime, humanDuration, relativeTime, studyStreak, weekdayShort,
} from "../../lib/date";
import { subjectIcon } from "../../lib/subjects";
import { reminderFireAt } from "../../lib/date";
import {
  notificationPermission, requestNotificationPermission, type PermissionState,
} from "../../lib/notifications";
import type { Grade } from "../../types";

function useParentData() {
  const { activeProfile, state } = useStore();
  const parent = activeProfile;
  const linked = parent?.linkedStudentId ? state.profiles[parent.linkedStudentId] : null;
  const work = linked
    ? state.work.filter((w) => w.studentId === linked.id || w.studentId === null)
    : [];
  const attempts = linked ? state.attempts.filter((a) => a.studentId === linked.id) : [];
  const homework = work.filter((w) => w.kind === "homework");
  const homeworkDone = homework.filter((w) => w.done).length;
  const tests = linked ? upcomingTests(state.work, linked.id, 5) : [];
  const sessions = linked ? state.sessions.filter((s) => s.studentId === linked.id) : [];
  return { parent, linked, work, attempts, homework, homeworkDone, tests, sessions, state };
}

export function ParentOverview() {
  const { parent, linked, work, attempts, homework, homeworkDone, tests, state } = useParentData();
  if (!parent || !linked) return null;
  const grade = (linked.grade ?? 7) as Grade;
  const preset = gradePreset(grade);
  const cards = parent.settings.homeCards;
  const weekly = weeklyMinutes(state, linked.id);
  const totalWeek = weekly.reduce((sum, day) => sum + day.minutes, 0);
  const prevWeek = minutesInRange(state, linked.id, -13, -7);
  const delta = prevWeek ? Math.round(((totalWeek - prevWeek) / prevWeek) * 100) : totalWeek ? 100 : 0;
  const subjectData = subjectStats(state.subjects, work, attempts);
  const quizAverage = attempts.length ? Math.round(attempts.reduce((sum, a) => sum + a.percent, 0) / attempts.length) : null;
  const streak = studyStreak([...state.sessions.filter((s) => s.studentId === linked.id).map((s) => s.date), ...attempts.map((a) => a.date)]);
  const completion = homework.length ? Math.round((homeworkDone / homework.length) * 100) : 0;
  const recentCompleted = work
    .filter((w) => w.done && w.completedAt)
    .sort((a, b) => +new Date(b.completedAt ?? "") - +new Date(a.completedAt ?? ""))
    .slice(0, 4);
  const weak = weakTopics(attempts, 3);

  return (
    <div className="page page-parent">
      <PageHeader
        eyebrow="Family view"
        title="Parent Dashboard"
        subtitle={`See upcoming tests, homework completion and study activity for ${linked.firstName}.`}
        actions={
          <>
            <span className="select-inline class-pill"><Icon name="graduation" size={15} /> Learner: {linked.firstName}, {preset.label}</span>
            <Button variant="secondary" icon="settings" onClick={() => navigate("/parent/settings")}>Appearance</Button>
            <Button icon="bell" onClick={() => navigate("/parent/reminders")}>Reminders</Button>
          </>
        }
      />

      <div className="stat-grid">
        <StatTile icon="check-square" tone="good" label="Homework completion" value={`${completion}%`} hint={`${homeworkDone} of ${homework.length} complete`} />
        <StatTile icon="timer" tone="amber" label="Study time" value={humanDuration(totalWeek)} hint="last 7 days" />
        <StatTile icon="clipboard" tone="accent" label="Quiz average" value={quizAverage !== null ? `${quizAverage}%` : "—"} hint={`${attempts.length} attempts`} />
        <StatTile icon="calendar" tone="pink" label="Upcoming tests" value={tests.length} hint={tests[0] ? `next ${formatDate(tests[0].due)}` : "none scheduled"} />
      </div>

      <div className="parent-top-grid">
        <Card
          title="Upcoming tests"
          subtitle="Tests and deadlines Ava is tracking."
          action={<Button size="sm" variant="ghost" iconAfter="arrow-right" onClick={() => navigate("/parent/progress")}>See progress</Button>}
        >
          {tests.length ? (
            <ul className="parent-test-list">
              {tests.slice(0, 4).map((test) => {
                const subject = state.subjects.find((s) => s.id === test.subjectId);
                return (
                  <li key={test.id}>
                    <span className={`subject-icon subject-${subject?.color ?? "indigo"}`}><Icon name="clipboard" size={18} /></span>
                    <div>
                      <strong>{test.title}</strong>
                      <span>{subject?.name} · {formatDate(test.due)} at {formatTime(test.due)}</span>
                    </div>
                    <Badge tone={test.priority === "high" ? "bad" : "warn"}>{test.priority}</Badge>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon="calendar" title="No tests coming up" body="New tests will appear here automatically." />
          )}
        </Card>

        {cards.weekly !== false ? (
          <Card title="Weekly study summary" subtitle="Minutes studied each day." action={<Badge tone={delta >= 0 ? "good" : "warn"}>{delta >= 0 ? "↑" : "↓"} {Math.abs(delta)}% vs last week</Badge>}>
            <div className="parent-week-total">
              <strong>{humanDuration(totalWeek)}</strong>
              <span>total study time</span>
            </div>
            <BarChart
              label="Weekly study minutes"
              data={weekly.map((day) => ({ label: weekdayShort(day.date), value: day.minutes }))}
              highlightLast
              height={130}
            />
          </Card>
        ) : null}
      </div>

      <div className="parent-mid-grid">
        {cards.progress !== false ? (
          <Card title="Recent progress" subtitle="Quiz accuracy by subject." action={<Button size="sm" variant="ghost" onClick={() => navigate("/parent/progress")}>View full progress →</Button>}>
            <ul className="parent-progress-list">
              {subjectData.map(({ subject, average, completion: subjectCompletion }) => (
                <li key={subject.id}>
                  <span className={`subject-icon subject-${subject.color}`}><Icon name={subjectIcon(subject)} size={18} /></span>
                  <div className="parent-progress-copy">
                    <div>
                      <strong>{subject.name}</strong>
                      <span>{average !== null ? `${average}% quiz average` : "No quizzes yet"}</span>
                    </div>
                    <ProgressBar value={average ?? subjectCompletion} tone={average === null ? "accent" : average >= 70 ? "good" : "warn"} label={`${subject.name} progress`} />
                  </div>
                  <strong>{average !== null ? `${average}%` : "—"}</strong>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        <div className="parent-side-stack">
          {cards.subjects !== false ? (
            <Card title="Subject averages">
              <ul className="subject-average-list">
                {subjectData.map(({ subject, average }) => (
                  <li key={subject.id}>
                    <span className={`subject-tag subject-${subject.color}`}>{subject.name}</span>
                    <strong>{average !== null ? `${average}%` : "—"}</strong>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
          {cards.streak !== false ? (
            <Card title="Study streak">
              <div className="parent-streak">
                <span className="streak-flame"><Icon name="flame" size={28} /></span>
                <div><strong>{streak} day{streak === 1 ? "" : "s"}</strong><span>in a row</span></div>
              </div>
              <p className="muted-text">A short session still counts. {weekly.filter((d) => d.minutes > 0).length} active days this week.</p>
            </Card>
          ) : null}
          <Card title="Homework completion">
            <div className="homework-completion">
              <strong>{completion}%</strong>
              <span>{homeworkDone} of {homework.length} homework tasks complete</span>
            </div>
            <ProgressBar value={completion} tone={completion >= 80 ? "good" : "warn"} label="Homework completion" />
            <Button size="sm" variant="secondary" full onClick={() => navigate("/parent/progress")}>See what is outstanding</Button>
          </Card>
        </div>
      </div>

      <div className="parent-bottom-grid">
        <Card title="Completed recently" subtitle="Work finished by Ava.">
          {recentCompleted.length ? (
            <ul className="completed-list">
              {recentCompleted.map((item) => (
                <li key={item.id}>
                  <span className="completed-check"><Icon name="check" size={13} /></span>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{relativeTime(item.completedAt!)} · {state.subjects.find((s) => s.id === item.subjectId)?.name}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">Nothing completed recently.</p>
          )}
        </Card>

        {weak.length ? (
          <Card title="Where support might help" subtitle={`Based on ${linked.firstName}'s saved quiz answers.`}>
            <ul className="weak-family-list">
              {weak.map((item) => (
                <li key={`${item.subjectId}-${item.topic}`}>
                  <div>
                    <strong>{item.topic}</strong>
                    <span>{state.subjects.find((s) => s.id === item.subjectId)?.name} · {item.percent}% correct</span>
                  </div>
                  <Badge tone={item.percent < 60 ? "bad" : "warn"}>{item.wrong} missed</Badge>
                </li>
              ))}
            </ul>
            <p className="muted-text">Encourage a short practice quiz or flashcard review rather than a long study session.</p>
          </Card>
        ) : null}
      </div>

      <div className="parent-links">
        <Button variant="secondary" icon="chart" onClick={() => navigate("/parent/progress")}>Full progress</Button>
        <Button variant="secondary" icon="bell" onClick={() => navigate("/parent/reminders")}>Reminder preferences</Button>
        <Button variant="ghost" icon="settings" onClick={() => navigate("/parent/settings")}>Dashboard cards &amp; appearance</Button>
      </div>
    </div>
  );
}

export function ParentProgress() {
  const { parent, linked, work, attempts, homework, homeworkDone, state } = useParentData();
  if (!parent || !linked) return null;
  const grade = (linked.grade ?? 7) as Grade;
  const preset = gradePreset(grade);
  const weekly = weeklyMinutes(state, linked.id);
  const totalWeek = weekly.reduce((sum, day) => sum + day.minutes, 0);
  const quizAverage = attempts.length ? Math.round(attempts.reduce((sum, a) => sum + a.percent, 0) / attempts.length) : null;
  const subjectData = subjectStats(state.subjects, work, attempts);
  const recentAttempts = attempts.slice().sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 8);
  const openWork = work.filter((w) => !w.done).sort((a, b) => +new Date(a.due) - +new Date(b.due)).slice(0, 5);
  const totalMinutes = state.sessions.filter((s) => s.studentId === linked.id).reduce((sum, s) => sum + s.minutes, 0);
  const flashcardReviews = state.decks
    .filter((d) => d.studentId === linked.id)
    .flatMap((d) => d.cards)
    .reduce((sum, card) => sum + card.reviews, 0);

  return (
    <div className="page page-parent">
      <PageHeader
        eyebrow={`${linked.firstName} · ${preset.label}`}
        title="Progress"
        subtitle="Homework, quiz results, study time and topic-level strengths, calculated from saved activity."
        actions={<Button variant="secondary" icon="settings" onClick={() => navigate("/parent/settings")}>Choose cards</Button>}
      />

      <div className="stat-grid">
        <StatTile icon="check-square" tone="good" label="Homework" value={`${homework.length ? Math.round((homeworkDone / homework.length) * 100) : 0}%`} hint={`${homeworkDone}/${homework.length} complete`} />
        <StatTile icon="clipboard" tone="accent" label="Quiz average" value={quizAverage !== null ? `${quizAverage}%` : "—"} hint={`pass mark ${PASS_MARK}%`} />
        <StatTile icon="timer" tone="amber" label="Study time" value={humanDuration(totalMinutes)} hint="all saved sessions" />
        <StatTile icon="layers" tone="pink" label="Flashcard reviews" value={flashcardReviews} hint="all decks" />
      </div>

      <div className="parent-progress-top">
        <Card title="Study time this week" subtitle={`${linked.firstName}'s saved study sessions.`} action={<Badge tone="neutral">{humanDuration(totalWeek)}</Badge>}>
          <BarChart
            label="Weekly study activity"
            data={weekly.map((day) => ({ label: weekdayShort(day.date), value: day.minutes }))}
            highlightLast
            height={160}
          />
          <div className="week-stats">
            <span><strong>{weekly.filter((d) => d.minutes > 0).length}</strong> active days</span>
            <span><strong>{humanDuration(totalWeek)}</strong> this week</span>
          </div>
        </Card>

        <Card title="Subject summary" subtitle="Quiz accuracy and task completion.">
          <ul className="subject-summary-list">
            {subjectData.map(({ subject, average, completed, total, open }) => (
              <li key={subject.id}>
                <span className={`subject-icon subject-${subject.color}`}><Icon name={subjectIcon(subject)} size={17} /></span>
                <div>
                  <strong>{subject.name}</strong>
                  <span>{completed}/{total} tasks · {open} open</span>
                </div>
                <span className="subject-summary-score">{average !== null ? `${average}%` : "—"}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="parent-progress-bottom">
        <Card title="Recent quiz results" subtitle="Scores are saved with the topic so gaps are easy to spot.">
          {recentAttempts.length ? (
            <ul className="attempt-list">
              {recentAttempts.map((attempt) => (
                <li key={attempt.id}>
                  <div className="attempt-row parent-attempt">
                    <span className={`attempt-score ${attempt.percent >= PASS_MARK ? "is-pass" : "is-fail"}`}>{attempt.percent}%</span>
                    <span className="attempt-copy">
                      <strong>{attempt.topic}</strong>
                      <span>{state.subjects.find((s) => s.id === attempt.subjectId)?.name} · {formatDate(attempt.date)} · {attempt.mode === "pop" ? "Pop quiz" : "Practice"}</span>
                    </span>
                    <Badge tone={attempt.percent >= PASS_MARK ? "good" : "warn"}>{attempt.score}/{attempt.total}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">No quiz attempts yet.</p>
          )}
        </Card>

        <Card title="Outstanding work" subtitle="What is still open, soonest first.">
          {openWork.length ? (
            <ul className="parent-open-list">
              {openWork.map((item) => (
                <li key={item.id}>
                  <span className={`subject-tag subject-${state.subjects.find((s) => s.id === item.subjectId)?.color ?? "indigo"}`}>
                    {state.subjects.find((s) => s.id === item.subjectId)?.name}
                  </span>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{formatDate(item.due)} · {item.kind}</span>
                  </div>
                  <Badge tone={item.priority === "high" ? "bad" : "warn"}>{item.priority}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="check" title="Everything is complete" body="No outstanding homework or revision." />
          )}
        </Card>
      </div>
    </div>
  );
}

export function ParentReminders() {
  const { parent, linked, tests, state } = useParentData();
  const { updateSettings, toast } = useStore();
  const [permission, setPermission] = useState<PermissionState>(() => notificationPermission());
  if (!parent || !linked) return null;

  const notifications = parent.settings.notifications;
  const setNotification = (key: keyof typeof notifications, value: boolean) => {
    updateSettings({ notifications: { ...notifications, [key]: value } });
  };

  const enableBrowser = async () => {
    if (notifications.browser) {
      setNotification("browser", false);
      toast("Browser notifications turned off.");
      return;
    }
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === "granted") {
      setNotification("browser", true);
      toast("Browser notifications enabled", "success");
    } else {
      toast("Browser notifications were not enabled. In-app preferences still save.", "warn");
    }
  };

  const linkedReminders = state.reminders.filter((r) => r.profileId === linked.id);
  const history = state.reminderLog
    .filter((r) => r.profileId === linked.id || r.profileId === parent.id)
    .slice(0, 8);
  const now = Date.now();

  return (
    <div className="page page-parent">
      <PageHeader
        eyebrow="Family reminders"
        title="Reminders"
        subtitle="Choose the updates you want about Ava's learning. These preferences belong to your parent profile."
        actions={<Button variant="secondary" icon="settings" onClick={() => navigate("/parent/settings")}>Notification settings</Button>}
      />

      <div className="parent-reminder-grid">
        <Card title="What would you like to receive?" subtitle="Saved separately from Ava's preferences.">
          <div className="settings-stack">
            <Toggle
              checked={notifications.tests}
              onChange={(value) => setNotification("tests", value)}
              label="Upcoming tests (2 days before)"
              description="A nudge when Ava has a test in the next two days."
            />
            <Toggle
              checked={notifications.plan}
              onChange={(value) => setNotification("plan", value)}
              label="Study plan reminders (weekly)"
              description="A weekly prompt to plan study time at home."
            />
            <Toggle
              checked={notifications.weekly}
              onChange={(value) => setNotification("weekly", value)}
              label="Weekly progress summary"
              description="Completion, quiz scores and study time for the week."
            />
            <Toggle
              checked={notifications.updates}
              onChange={(value) => setNotification("updates", value)}
              label="Progress updates"
              description="Occasional updates when a subject needs attention."
            />
            <div className="permission-box">
              <div className="permission-copy">
                <span className={`permission-dot ${notifications.browser ? "is-on" : ""}`} />
                <div>
                  <strong>Browser notifications</strong>
                  <p>
                    {permission === "granted"
                      ? "Allowed. Alerts can fire while Study Compass is open in a tab."
                      : permission === "denied"
                        ? "Blocked in your browser settings. In-app messages still work."
                        : permission === "unsupported"
                          ? "Not supported in this browser. In-app messages still work."
                          : "Enable to let your browser ask permission."}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant={notifications.browser ? "secondary" : "primary"}
                icon="bell"
                onClick={enableBrowser}
                disabled={permission === "unsupported"}
              >
                {notifications.browser ? "Turn off" : "Enable"}
              </Button>
            </div>
          </div>
        </Card>

        <Card title="Ava's upcoming tests" subtitle="Reminders set by your child are shown here for context.">
          {tests.length ? (
            <ul className="parent-reminder-tests">
              {tests.map((test) => {
                const reminders = linkedReminders.filter((r) => r.workId === test.id && r.enabled);
                return (
                  <li key={test.id}>
                    <div className="parent-reminder-head">
                      <span className={`subject-icon subject-${state.subjects.find((s) => s.id === test.subjectId)?.color ?? "indigo"}`}>
                        <Icon name="clipboard" size={17} />
                      </span>
                      <div>
                        <strong>{test.title}</strong>
                        <span>{formatDate(test.due)} at {formatTime(test.due)}</span>
                      </div>
                      <Badge tone={reminders.length ? "good" : "neutral"}>{reminders.length} reminder{reminders.length === 1 ? "" : "s"}</Badge>
                    </div>
                    {reminders.length ? (
                      <ul className="parent-reminder-rules">
                        {reminders.map((reminder) => {
                          const fire = reminderFireAt(test.due, reminder.leadDays, reminder.time);
                          return (
                            <li key={reminder.id}>
                              <Icon name="bell" size={13} />
                              {reminder.leadDays === 0 ? "On the day" : `${reminder.leadDays} day${reminder.leadDays === 1 ? "" : "s"} before`} at {reminder.time}
                              <span className={fire.getTime() < now ? "muted-text" : ""}>· {fire.getTime() < now ? "passed" : formatDateTime(fire)}</span>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="reminder-empty">No reminders set. Ava can add them in Test Reminders.</p>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon="bell" title="No upcoming tests" body="Tests appear here with any reminders Ava has scheduled." />
          )}
        </Card>
      </div>

      <Card title="Family reminder history" subtitle="Reminders that have fired for Ava's tests.">
        {history.length ? (
          <ul className="history-list">
            {history.map((entry) => (
              <li key={entry.id}>
                <span className="activity-icon activity-task"><Icon name="bell" size={15} /></span>
                <div>
                  <strong>{entry.label}</strong>
                  <span>{relativeTime(entry.firedAt)} · {entry.channel === "browser" ? "browser + in-app" : "in-app"}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted-text">No reminders have fired yet.</p>
        )}
        <Callout tone="info" icon="lightbulb" title="Reminder tip">
          For a test at 9:00 AM, a “1 day before at 6:00 PM” reminder fires the evening before. Test date changes recalculate it automatically.
        </Callout>
      </Card>
    </div>
  );
}
