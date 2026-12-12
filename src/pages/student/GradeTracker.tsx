import { useEffect, useState } from "react";
import { useStore } from "../../state/store";
import {
  PageHeader, Card, Button, Badge, Modal, Field, EmptyState, IconButton, ProgressBar, Callout, Checkbox,
} from "../../components/ui";
import { Icon } from "../../components/Icon";
import { navigate } from "../../app/router";
import { subjectIcon } from "../../lib/subjects";
import { clamp, daysUntil, formatDate } from "../../lib/date";
import { weightedGrade } from "../../lib/scoring";
import type { Assessment, Grade } from "../../types";

export function GradeTrackerPage() {
  const { activeProfile, state, addAssessment, updateAssessment, deleteAssessment } = useStore();
  const [subjectId, setSubjectId] = useState(state.subjects[0]?.id ?? "math");
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Assessment | null>(null);

  if (!activeProfile) return null;
  const grade = (activeProfile.grade ?? 7) as Grade;
  const subjects = state.subjects;
  const assessments = state.assessments.filter((a) => a.studentId === activeProfile.id);
  const subject = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  const subjectAssessments = assessments.filter((a) => a.subjectId === subject?.id);
  const gradeInfo = weightedGrade(subjectAssessments);
  const allGraded = assessments.filter((a) => a.score !== null);
  const overallCurrent = allGraded.length
    ? Math.round((allGraded.reduce((sum, a) => sum + (a.score ?? 0) * a.weight, 0) / allGraded.reduce((sum, a) => sum + a.weight, 0)) * 10) / 10
    : null;

  const upcoming = subjectAssessments.find((a) => a.score === null);
  const projections = subjects.map((item) => {
    const info = weightedGrade(assessments.filter((a) => a.subjectId === item.id));
    return { subject: item, ...info };
  }).filter((p) => p.current !== null);

  const projectionValues = projections.filter((p) => p.projected !== null);
  const overallProjected = projectionValues.length
    ? Math.round((projectionValues.reduce((sum, p) => sum + (p.projected ?? 0), 0) / projectionValues.length) * 10) / 10
    : null;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Marks &amp; projections"
        title="Grade Tracker"
        subtitle="Track assessment weights, see your current weighted grade, and project an upcoming score."
        actions={<Button icon="plus" onClick={() => setAddOpen(true)}>Add assessment</Button>}
      />

      {grade === 10 && activeProfile.exam ? (
        <div className="exam-strip">
          <span className="exam-strip-icon"><Icon name="calendar" size={22} /></span>
          <div>
            <strong>{activeProfile.exam.name} · {Math.max(0, daysUntil(activeProfile.exam.date))} days to go</strong>
            <span>{formatDate(activeProfile.exam.date, { weekday: "long", day: "numeric", month: "long" })} · use the tracker with your revision plan.</span>
          </div>
          <Button size="sm" variant="secondary" icon="sparkles" onClick={() => navigate("/assistant")}>Revision plan</Button>
        </div>
      ) : null}

      <div className="grade-tracker-top">
        <Card className="grade-big-card grade-current">
          <span className="grade-card-label"><Icon name="graduation" size={16} /> Current weighted grade</span>
          <strong>{gradeInfo.current !== null ? `${gradeInfo.current}%` : "—"}</strong>
          <p>{subject?.name ?? "Subject"} · {Math.round(gradeInfo.gradedWeight)}% of weight graded</p>
          <ProgressBar value={gradeInfo.current ?? 0} tone={gradeInfo.current && gradeInfo.current >= 70 ? "good" : "warn"} label="Current weighted grade" />
        </Card>
        <Card className="grade-big-card grade-projected">
          <span className="grade-card-label"><Icon name="arrow-up" size={16} /> Projected grade</span>
          <strong>{gradeInfo.projected !== null ? `${gradeInfo.projected}%` : "—"}</strong>
          <p>
            {upcoming
              ? `If you score ${upcoming.expected ?? 0}% on ${upcoming.name}`
              : "Add an upcoming assessment with an expected score"}
          </p>
          <ProgressBar value={gradeInfo.projected ?? 0} tone="teal" label="Projected grade" />
        </Card>
        <Card className="grade-overview-card">
          <span className="grade-card-label">Across all subjects</span>
          <div className="overview-grade-row">
            <div><strong>{overallCurrent !== null ? `${overallCurrent}%` : "—"}</strong><span>current</span></div>
            <Icon name="arrow-right" size={18} />
            <div><strong>{overallProjected !== null ? `${overallProjected}%` : "—"}</strong><span>projected</span></div>
          </div>
          <p className="muted-text">Projection stays separate from your current grade until a mark is entered.</p>
        </Card>
      </div>

      <div className="subject-pills grade-subject-pills" role="tablist" aria-label="Choose a subject">
        {subjects.map((item) => {
          const info = weightedGrade(assessments.filter((a) => a.subjectId === item.id));
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === subject?.id}
              className={`subject-pill ${item.id === subject?.id ? "is-active" : ""}`}
              onClick={() => setSubjectId(item.id)}
            >
              <span className={`subject-icon subject-${item.color}`}><Icon name={subjectIcon(item)} size={16} /></span>
              <span>{item.name}</span>
              {info.current !== null ? <span className="pill-score">{info.current}%</span> : null}
            </button>
          );
        })}
      </div>

      <Card
        title={`Assessment details · ${subject?.name ?? "Subject"}`}
        subtitle="Weights are the percentage each assessment contributes. Enter marks out of 100."
        action={<Badge tone="neutral">{subjectAssessments.length} assessment{subjectAssessments.length === 1 ? "" : "s"}</Badge>}
      >
        {subjectAssessments.length ? (
          <div className="grade-table-wrap">
            <table className="grade-table">
              <thead>
                <tr>
                  <th scope="col">Assessment</th>
                  <th scope="col">Weight</th>
                  <th scope="col">Score</th>
                  <th scope="col">Expected (projection)</th>
                  <th scope="col">Weighted</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {subjectAssessments.map((assessment) => (
                  <tr key={assessment.id} className={assessment.score === null ? "is-upcoming" : ""}>
                    <td>
                      <div className="assessment-name">
                        <strong>{assessment.name}</strong>
                        {assessment.score === null ? <Badge tone="info">Upcoming</Badge> : null}
                        {assessment.due ? <span>{formatDate(assessment.due)}</span> : null}
                      </div>
                    </td>
                    <td>
                      <div className="weight-input">
                        <input
                          type="number"
                          className="input input-sm"
                          min={0}
                          max={100}
                          step={5}
                          value={assessment.weight}
                          aria-label={`Weight for ${assessment.name}`}
                          onChange={(event) => updateAssessment(assessment.id, { weight: clamp(Number(event.target.value) || 0, 0, 100) })}
                        />
                        <span>%</span>
                      </div>
                    </td>
                    <td>
                      {assessment.score !== null ? (
                        <div className="weight-input">
                          <input
                            type="number"
                            className="input input-sm"
                            min={0}
                            max={100}
                            value={assessment.score}
                            aria-label={`Score for ${assessment.name}`}
                            onChange={(event) => updateAssessment(assessment.id, { score: clamp(Number(event.target.value) || 0, 0, 100) })}
                          />
                          <span>%</span>
                        </div>
                      ) : (
                        <span className="not-marked">Not marked</span>
                      )}
                    </td>
                    <td>
                      {assessment.score === null ? (
                        <div className="weight-input">
                          <input
                            type="number"
                            className="input input-sm"
                            min={0}
                            max={100}
                            value={assessment.expected ?? ""}
                            placeholder="—"
                            aria-label={`Expected score for ${assessment.name}`}
                            onChange={(event) => updateAssessment(assessment.id, { expected: event.target.value === "" ? null : clamp(Number(event.target.value), 0, 100) })}
                          />
                          <span>%</span>
                        </div>
                      ) : (
                        <span className="muted-text">—</span>
                      )}
                    </td>
                    <td>
                      <strong>{assessment.score !== null ? `${Math.round(assessment.score * assessment.weight) / 100}%` : "—"}</strong>
                    </td>
                    <td>
                      <IconButton icon="trash" size="sm" variant="danger" label={`Delete ${assessment.name}`} onClick={() => setDeleteTarget(assessment)} />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4}>Current weighted grade</td>
                  <td colSpan={2}><strong>{gradeInfo.current !== null ? `${gradeInfo.current}%` : "—"}</strong></td>
                </tr>
                {upcoming ? (
                  <tr className="projection-row">
                    <td colSpan={4}>Projected with {upcoming.expected ?? 0}% on {upcoming.name}</td>
                    <td colSpan={2}><strong>{gradeInfo.projected !== null ? `${gradeInfo.projected}%` : "—"}</strong></td>
                  </tr>
                ) : null}
              </tfoot>
            </table>
          </div>
        ) : (
          <EmptyState
            icon="trophy"
            title="No assessments yet"
            body="Add your first assessment with its weight to start tracking a weighted grade."
            action={<Button icon="plus" onClick={() => setAddOpen(true)}>Add assessment</Button>}
          />
        )}

        {upcoming ? (
          <Callout tone="info" icon="arrow-up" title="How the projection works">
            <p>
              Your current grade uses only marked assessments. The projection adds your expected {upcoming.expected ?? 0}% for “{upcoming.name}” at its {upcoming.weight}% weight,
              without changing the current grade. Once you enter the real mark, it becomes part of your current grade.
            </p>
          </Callout>
        ) : null}
      </Card>

      {projections.length ? (
        <Card title="Subject overview" subtitle="Current and projected grades by subject.">
          <div className="subject-grade-grid">
            {projections.map(({ subject: item, current, projected }) => (
              <button key={item.id} type="button" className="subject-grade-card" onClick={() => setSubjectId(item.id)}>
                <span className={`subject-icon subject-${item.color}`}><Icon name={subjectIcon(item)} size={17} /></span>
                <div>
                  <strong>{item.name}</strong>
                  <span>{current}% current {projected !== null && projected !== current ? `· ${projected}% projected` : ""}</span>
                </div>
                <Icon name="chevron-right" size={16} />
              </button>
            ))}
          </div>
        </Card>
      ) : null}

      <AssessmentModal
        open={addOpen}
        subjectId={subject?.id ?? "math"}
        subjects={subjects}
        onClose={() => setAddOpen(false)}
        onSave={(input) => {
          addAssessment(input);
          setAddOpen(false);
        }}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this assessment?"
        icon="trash"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Keep it</Button>
            <Button variant="danger" onClick={() => { if (deleteTarget) deleteAssessment(deleteTarget.id); setDeleteTarget(null); }}>
              Delete
            </Button>
          </>
        }
      >
        <p>“{deleteTarget?.name}” will be removed from your grade calculation.</p>
      </Modal>
    </div>
  );
}

function AssessmentModal({
  open,
  subjectId,
  subjects,
  onClose,
  onSave,
}: {
  open: boolean;
  subjectId: string;
  subjects: ReturnType<typeof useStore>["state"]["subjects"];
  onClose: () => void;
  onSave: (input: Omit<Assessment, "id" | "studentId">) => void;
}) {
  const [name, setName] = useState("");
  const [selectedSubject, setSelectedSubject] = useState(subjectId);
  const [weight, setWeight] = useState(20);
  const [score, setScore] = useState("");
  const [upcoming, setUpcoming] = useState(false);
  const [expected, setExpected] = useState("80");

  useEffect(() => {
    if (!open) return;
    setSelectedSubject(subjectId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, subjectId]);

  const save = () => {
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      subjectId: selectedSubject,
      weight: clamp(weight, 0, 100),
      score: upcoming || score === "" ? null : clamp(Number(score), 0, 100),
      expected: upcoming || score === "" ? clamp(Number(expected) || 0, 0, 100) : null,
    });
    setName("");
    setScore("");
    setUpcoming(false);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add an assessment"
      subtitle="Weight is how much this piece counts toward the subject grade."
      icon="trophy"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button icon="plus" onClick={save} disabled={!name.trim()}>Add assessment</Button>
        </>
      }
    >
      <div className="form">
        <Field label="Assessment name" htmlFor="as-name">
          <input id="as-name" className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Unit quiz – fractions" autoFocus />
        </Field>
        <div className="field-row">
          <Field label="Subject">
            <select className="input" value={selectedSubject} onChange={(event) => setSelectedSubject(event.target.value)}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Weight" hint="Percent of subject grade">
            <input type="number" className="input" min={0} max={100} step={5} value={weight} onChange={(event) => setWeight(Number(event.target.value))} />
          </Field>
        </div>
        <Checkbox
          checked={upcoming}
          onChange={setUpcoming}
          label="Not marked yet (upcoming)"
          description="Use an expected score for a separate projection."
        />
        {upcoming ? (
          <Field label="Expected score">
            <input type="number" className="input" min={0} max={100} value={expected} onChange={(event) => setExpected(event.target.value)} />
          </Field>
        ) : (
          <Field label="Score (leave blank if not marked yet)">
            <input type="number" className="input" min={0} max={100} value={score} onChange={(event) => setScore(event.target.value)} placeholder="e.g. 86" />
          </Field>
        )}
      </div>
    </Modal>
  );
}
