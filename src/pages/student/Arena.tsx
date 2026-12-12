import { useState } from "react";
import { useStore } from "../../state/store";
import { useQuiz } from "../../state/quiz";
import { PageHeader, Card, Button, Badge, ProgressBar, EmptyState, Segmented } from "../../components/ui";
import { Icon } from "../../components/Icon";
import { navigate } from "../../app/router";
import { gradePreset } from "../../lib/grade";
import { buildLeaderboard, PASS_MARK } from "../../lib/scoring";
import { daysUntil, formatDate } from "../../lib/date";
import type { ChallengeEntry, Grade } from "../../types";

function challengeSort(a: ChallengeEntry, b: ChallengeEntry): number {
  return b.score - a.score || a.seconds - b.seconds || +new Date(a.at) - +new Date(b.at);
}

function shortTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m}m ${s}s` : `${m}m`;
}

export function ArenaPage() {
  const { activeProfile, state } = useStore();
  const { startQuiz } = useQuiz();
  const [tab, setTab] = useState<"arena" | "leaderboard">("arena");

  if (!activeProfile) return null;
  const grade = (activeProfile.grade ?? 7) as Grade;
  const preset = gradePreset(grade);
  const challenge = state.challenges
    .filter((item) => item.grade === grade)
    .sort((a, b) => +new Date(a.closesAt) - +new Date(b.closesAt))[0];

  const attempts = state.attempts.filter((attempt) => attempt.studentId === activeProfile.id);
  const rows = buildLeaderboard(activeProfile, attempts, state.peers);
  const me = rows.find((row) => row.isMe)!;
  const month = new Intl.DateTimeFormat("en-GB", { month: "long" }).format(new Date());

  if (!challenge) {
    return (
      <div className="page page-arena">
        <PageHeader
          eyebrow="Compete & improve"
          title="Arena"
          subtitle="Quiz challenges and the full class leaderboard."
          actions={<Button variant="secondary" icon="play" onClick={() => navigate("/learning")}>Practice</Button>}
        />
        <Card>
          <EmptyState
            icon="rocket"
            title="No challenge for this grade yet"
            body="Try the practice quizzes in My Learning while the next arena opens."
            action={<Button onClick={() => navigate("/learning?tab=quizzes")}>Open practice</Button>}
          />
        </Card>
      </div>
    );
  }

  const entries = [...challenge.entries].sort(challengeSort);
  const myEntry = entries.find((entry) => entry.studentId === activeProfile.id);
  const myRank = myEntry ? entries.findIndex((entry) => entry.studentId === activeProfile.id) + 1 : null;
  const questionCount = challenge.questionIds.length;
  const closesIn = daysUntil(challenge.closesAt);
  const topEntries = entries.slice(0, 3);

  const enterChallenge = () => {
    startQuiz({
      subjectId: challenge.subjectId,
      topic: challenge.topic,
      grade: challenge.grade,
      mode: "global",
      questionIds: challenge.questionIds,
      count: questionCount,
      title: challenge.title,
      timePerQuestion: challenge.secondsPerQuestion,
      challengeId: challenge.id,
    });
  };

  return (
    <div className="page page-arena">
      <PageHeader
        eyebrow="Compete & improve"
        title="Arena"
        subtitle="Take the class quiz challenge, then see every student on the leaderboard."
        actions={
          <Button variant="secondary" icon="play" onClick={() => navigate("/learning?tab=quizzes")}>
            Practice first
          </Button>
        }
      />

      <Segmented<"arena" | "leaderboard">
        label="Arena view"
        value={tab}
        onChange={setTab}
        options={[
          { value: "arena", label: "Global quiz", icon: "rocket" },
          { value: "leaderboard", label: "All students", icon: "trophy" },
        ]}
        className="arena-tabs"
      />

      {tab === "arena" ? (
        <>
          <section className="arena-hero">
            <div className="arena-hero-copy">
              <span className="pill pill-on-dark"><Icon name="rocket" size={14} /> Global quiz · {preset.label}</span>
              <h2>{challenge.title}</h2>
              <p>{challenge.description}</p>
              <div className="arena-meta">
                <span><Icon name="calendar" size={14} /> Closes {formatDate(challenge.closesAt)}</span>
                <span><Icon name="clock" size={14} /> {challenge.secondsPerQuestion}s per question · more for written answers</span>
                <span><Icon name="target" size={14} /> {questionCount} questions</span>
                <span><Icon name="users" size={14} /> {entries.length} on the board</span>
              </div>
              <div className="arena-actions">
                <Button icon="play" onClick={enterChallenge}>
                  {myEntry ? "Beat your best score" : "Enter challenge"}
                </Button>
                <Button variant="secondary" icon="book-open" onClick={() => navigate(`/learning?subject=${challenge.subjectId}&tab=quizzes`)}>
                  Revise first
                </Button>
              </div>
            </div>
            <div className="arena-my-rank">
              <span className="arena-my-label"><Icon name="trophy" size={15} /> Your best</span>
              {myEntry ? (
                <>
                  <strong>#{myRank}</strong>
                  <span>{myEntry.score}/{myEntry.total} correct · {shortTime(myEntry.seconds)}</span>
                  <span className="arena-my-of">of {entries.length} students</span>
                </>
              ) : (
                <>
                  <strong>—</strong>
                  <span>Not entered yet</span>
                  <span className="arena-my-of">One attempt puts you on the board</span>
                </>
              )}
            </div>
          </section>

          <div className="arena-grid">
            <Card
              title="Challenge standings"
              subtitle={`Best score wins · ties go to the fastest time · closes in ${Math.max(0, closesIn)} day${closesIn === 1 ? "" : "s"}`}
              action={<Badge tone="accent" icon="users">{entries.length} students</Badge>}
            >
              <ol className="arena-standings">
                {entries.map((entry, index) => {
                  const isMe = entry.studentId === activeProfile.id;
                  return (
                    <li key={entry.id} className={isMe ? "is-me" : ""}>
                      <span className={`lb-rank rank-${index + 1}`}>{index + 1}</span>
                      <span className="lb-avatar">{entry.initials}</span>
                      <span className="arena-entry-name">
                        {entry.name}
                        {isMe ? <Badge tone="accent">You</Badge> : null}
                      </span>
                      <span className="arena-entry-score">{entry.score}/{entry.total}</span>
                      <span className="arena-entry-time"><Icon name="clock" size={13} /> {shortTime(entry.seconds)}</span>
                    </li>
                  );
                })}
              </ol>
              {!myEntry ? (
                <div className="arena-prompt">
                  <span><Icon name="rocket" size={18} /> You have not entered yet. The same {questionCount} questions, one fair board.</span>
                  <Button size="sm" icon="play" onClick={enterChallenge}>Join now</Button>
                </div>
              ) : null}
              <p className="arena-fineprint">
                Retries only improve your best score. Every student gets the same questions and timer; correct answers still earn a monthly quiz pass.
              </p>
            </Card>

            <div className="arena-side">
              <Card title="Top of the arena" subtitle="The three to beat.">
                <ol className="arena-podium">
                  {topEntries.map((entry, index) => (
                    <li key={entry.id}>
                      <span className={`podium-rank podium-${index + 1}`}>{index + 1}</span>
                      <span className="lb-avatar">{entry.initials}</span>
                      <div>
                        <strong>{entry.name}</strong>
                        <span>{shortTime(entry.seconds)}</span>
                      </div>
                      <strong className="podium-score">{entry.score}/{entry.total}</strong>
                    </li>
                  ))}
                </ol>
              </Card>
              <Card title="Why compete?">
                <ul className="feature-list">
                  <li><Icon name="target" size={15} /> Same questions for everyone, so the comparison is fair.</li>
                  <li><Icon name="refresh" size={15} /> Retry to sharpen a topic and move up the board.</li>
                  <li><Icon name="trophy" size={15} /> The Arena is separate from the monthly quiz-pass leaderboard.</li>
                </ul>
                <Button size="sm" variant="secondary" full onClick={() => setTab("leaderboard")}>See all students</Button>
              </Card>
            </div>
          </div>
        </>
      ) : (
        <div className="arena-monthly">
          <section className="arena-monthly-hero">
            <div>
              <span className="page-eyebrow">Monthly leaderboard · {month}</span>
              <h2>All students, one board</h2>
              <p>
                Ranked by distinct quizzes passed at {PASS_MARK}% or more. Repeating a quiz does not add another pass.
                The Arena quiz challenge has its own board above.
              </p>
            </div>
            <div className="arena-monthly-me">
              <span>Your position</span>
              <strong>#{me.rank}</strong>
              <em>{me.passes} quiz{me.passes === 1 ? "" : "zes"} passed</em>
            </div>
          </section>

          <Card
            title={`${preset.label} · ${rows.length} students`}
            subtitle={`Every classmate on the board · ${month} · pass mark ${PASS_MARK}%`}
            action={<Button size="sm" variant="secondary" icon="play" onClick={() => navigate("/learning?tab=quizzes")}>Pass another quiz</Button>}
          >
            <ol className="leaderboard-full arena-full-board">
              {rows.map((row) => (
                <li key={row.id} className={row.isMe ? "is-me" : ""}>
                  <span className={`lb-rank rank-${row.rank}`}>{row.rank}</span>
                  <span className="lb-avatar">{row.initials}</span>
                  <span className="lb-name">
                    {row.name}
                    {row.isMe ? <Badge tone="accent">You</Badge> : null}
                  </span>
                  <span className="lb-bar"><ProgressBar value={Math.min(row.passes, 10)} max={10} tone="accent" /></span>
                  <strong className="lb-count">{row.passes}</strong>
                  <span className="lb-label">passed</span>
                </li>
              ))}
            </ol>
            <div className="leaderboard-foot">
              <span><Icon name="target" size={15} /> Counts distinct subject + topic quizzes</span>
              <span><Icon name="refresh" size={15} /> Resets on the 1st of each month</span>
              <Button size="sm" icon="play" onClick={() => setTab("arena")}>Open the global quiz</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
