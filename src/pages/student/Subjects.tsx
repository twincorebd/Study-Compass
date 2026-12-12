import { useEffect, useState } from "react";
import { useStore } from "../../state/store";
import { useQuiz } from "../../state/quiz";
import { PageHeader, Card, Button, Badge, Modal, Field, EmptyState, ProgressBar, IconButton, Callout } from "../../components/ui";
import { Icon } from "../../components/Icon";
import { NoteCard } from "../../components/NoteCard";
import { navigate, useRoute } from "../../app/router";
import { notesFor, topicsFor } from "../../data/curriculum";
import { subjectIcon, SUBJECT_COLORS, SUBJECT_ICON_OPTIONS } from "../../lib/subjects";
import { subjectStats, weightedGrade } from "../../lib/scoring";
import { daysUntil, dueLabel, formatDate, relativeTime } from "../../lib/date";
import type { AccentId, Grade, PersonalNote, Subject, SubjectIcon } from "../../types";

const ACCENT_LABEL: Record<AccentId, string> = {
  indigo: "Indigo",
  teal: "Teal",
  amber: "Amber",
  pink: "Pink",
  violet: "Violet",
};

export function SubjectsPage() {
  const { activeProfile, state } = useStore();
  const route = useRoute();
  const [editing, setEditing] = useState<Subject | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const editId = route.query.get("edit");
    if (!editId) return;
    const subject = state.subjects.find((s) => s.id === editId);
    if (subject) {
      setEditing(subject);
      setModalOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.query]);

  if (!activeProfile) return null;
  const mine = state.subjects;
  const subjects = state.work.filter((w) => w.studentId === activeProfile.id || w.studentId === null);
  const stats = subjectStats(mine, subjects, state.attempts.filter((a) => a.studentId === activeProfile.id));
  const grade = (activeProfile.grade ?? 7) as Grade;

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (subject: Subject) => {
    setEditing(subject);
    setModalOpen(true);
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Organise"
        title="My Subjects"
        subtitle="All your subjects, deadlines and study resources in one place."
        actions={<Button icon="plus" onClick={openAdd}>Add subject</Button>}
      />

      {mine.length === 0 ? (
        <Card>
          <EmptyState
            icon="book"
            title="No subjects yet"
            body="Add Mathematics, Science or any subject you are studying to connect tasks, notes and quizzes."
            action={<Button icon="plus" onClick={openAdd}>Add your first subject</Button>}
          />
        </Card>
      ) : (
        <div className={`subject-grid ${grade === 5 ? "subject-grid-big" : ""}`}>
          {stats.map(({ subject, open, average, next, total, completed }) => {
            const hasNotes = notesFor(grade, subject.id).length > 0;
            return (
              <article className="subject-card" key={subject.id}>
                <button
                  type="button"
                  className="subject-card-main"
                  onClick={() => navigate(`/subjects/${subject.id}`)}
                  aria-label={`Open ${subject.name}`}
                >
                  <span className={`subject-icon subject-${subject.color}`}>
                    <Icon name={subjectIcon(subject)} size={26} />
                  </span>
                  <div className="subject-card-copy">
                    <div className="subject-card-title">
                      <h2>{subject.name}</h2>
                      <Badge tone="neutral">Grade {grade}</Badge>
                    </div>
                    <p>{open} open task{open === 1 ? "" : "s"} · {completed}/{total} complete</p>
                    {next ? (
                      <span className={`subject-next ${daysUntil(next.due) < 0 ? "is-overdue" : ""}`}>
                        <Icon name="calendar" size={14} />
                        Next: {next.title} · {formatDate(next.due)}
                      </span>
                    ) : (
                      <span className="subject-next is-clear"><Icon name="check" size={14} /> Nothing due</span>
                    )}
                  </div>
                  <div className="subject-card-side">
                    {average !== null ? (
                      <span className="subject-score" title="Average quiz score">{average}%</span>
                    ) : (
                      <span className="subject-score is-empty">New</span>
                    )}
                    <ProgressBar value={total ? (completed / total) * 100 : 0} label={`${subject.name} tasks completed`} />
                    <span className="subject-material-hint">{hasNotes ? "Notes & practice ready" : "Add your own tasks"}</span>
                  </div>
                  <Icon name="chevron-right" size={20} className="subject-chevron" />
                </button>
                <div className="subject-card-foot">
                  <button type="button" className="link-btn" onClick={() => navigate(`/learning?subject=${subject.id}`)}>
                    <Icon name="play" size={14} /> Practise
                  </button>
                  <button type="button" className="link-btn" onClick={() => openEdit(subject)}>
                    <Icon name="pencil" size={14} /> Edit subject
                  </button>
                </div>
              </article>
            );
          })}
          <button type="button" className="subject-add-card" onClick={openAdd}>
            <span><Icon name="plus" size={24} /></span>
            <strong>Add another subject</strong>
            <p>Humanities, Art, Computing — whatever you are studying.</p>
          </button>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : "Add a subject"}
        subtitle={editing ? "Renaming keeps every task, note and quiz attached." : "We will connect tasks, notes and practice for this subject."}
        icon="book"
        footer={null}
      >
        <SubjectForm
          initial={editing}
          onDone={() => setModalOpen(false)}
        />
      </Modal>
    </div>
  );
}

export function SubjectForm({ initial, onDone }: { initial: Subject | null; onDone: () => void }) {
  const { addSubject, updateSubject, deleteSubject } = useStore();
  const [name, setName] = useState(initial?.name ?? "");
  const [icon, setIcon] = useState<SubjectIcon>(initial?.icon ?? "book");
  const [color, setColor] = useState<AccentId>(initial?.color ?? "indigo");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setName(initial?.name ?? "");
    setIcon(initial?.icon ?? "book");
    setColor(initial?.color ?? "indigo");
  }, [initial]);

  const save = () => {
    const clean = name.trim();
    if (!clean) return;
    if (initial) updateSubject(initial.id, { name: clean, icon, color });
    else addSubject({ name: clean, icon, color });
    onDone();
  };

  return (
    <div className="form">
      <Field label="Subject name" htmlFor="subject-name">
        <input
          id="subject-name"
          className="input"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Humanities"
          maxLength={40}
          autoFocus
          onKeyDown={(event) => { if (event.key === "Enter") save(); }}
        />
      </Field>

      <Field label="Icon">
        <div className="icon-picker" role="group" aria-label="Subject icon">
          {SUBJECT_ICON_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`icon-choice ${icon === option.value ? "is-active" : ""}`}
              onClick={() => setIcon(option.value)}
              aria-pressed={icon === option.value}
              aria-label={option.label}
              title={option.label}
            >
              <Icon name={option.value} size={22} />
            </button>
          ))}
        </div>
      </Field>

      <div className="accent-field">
        <span className="field-label">Colour</span>
        <div className="accent-row" role="group" aria-label="Subject colour">
          {SUBJECT_COLORS.map((accent) => (
            <button
              key={accent}
              type="button"
              className={`accent-dot accent-${accent} ${color === accent ? "is-active" : ""}`}
              aria-label={ACCENT_LABEL[accent]}
              aria-pressed={color === accent}
              onClick={() => setColor(accent)}
              title={ACCENT_LABEL[accent]}
            >
              {color === accent ? <Icon name="check" size={15} /> : null}
            </button>
          ))}
        </div>
      </div>

      <div className="modal-form-actions">
        <Button variant="secondary" onClick={onDone}>Cancel</Button>
        <Button icon="check" onClick={save} disabled={!name.trim()}>
          {initial ? "Save changes" : "Add subject"}
        </Button>
      </div>

      {initial && !["math", "science", "english"].includes(initial.id) ? (
        <div className="danger-zone">
          {!confirmDelete ? (
            <button type="button" className="link-btn link-danger" onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" size={14} /> Delete this subject
            </button>
          ) : (
            <Callout tone="warn" icon="alert" title="Delete this subject?">
              <p>Tasks, grade entries and flashcard decks for {initial.name} will be removed. This cannot be undone.</p>
              <div className="inline-actions">
                <Button size="sm" variant="secondary" onClick={() => setConfirmDelete(false)}>Keep subject</Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    deleteSubject(initial.id);
                    onDone();
                    navigate("/subjects");
                  }}
                >
                  Delete
                </Button>
              </div>
            </Callout>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function SubjectDetailPage({ subjectId }: { subjectId: string }) {
  const { activeProfile, state, toggleWork } = useStore();
  const { startQuiz } = useQuiz();
  const [noteEditor, setNoteEditor] = useState<PersonalNote | "new" | null>(null);

  if (!activeProfile) return null;
  const subject = state.subjects.find((s) => s.id === subjectId);
  const grade = (activeProfile.grade ?? 7) as Grade;

  if (!subject) {
    return (
      <div className="page">
        <PageHeader title="Subject not found" subtitle="It may have been deleted." />
        <Card>
          <EmptyState title="That subject is not here" action={<Button onClick={() => navigate("/subjects")}>Back to subjects</Button>} />
        </Card>
      </div>
    );
  }

  const subjectWork = state.work
    .filter((w) => w.subjectId === subject.id && (w.studentId === activeProfile.id || w.studentId === null))
    .sort((a, b) => +new Date(a.due) - +new Date(b.due));
  const open = subjectWork.filter((w) => !w.done);
  const notes = notesFor(grade, subject.id);
  const topics = topicsFor(grade, subject.id);
  const attempts = state.attempts.filter((a) => a.studentId === activeProfile.id && a.subjectId === subject.id);
  const decks = state.decks.filter((d) => d.subjectId === subject.id);
  const myNotes = state.personalNotes.filter((note) => note.studentId === activeProfile.id && note.subjectId === subject.id);
  const assessments = state.assessments.filter((a) => a.studentId === activeProfile.id && a.subjectId === subject.id);
  const gradeInfo = weightedGrade(assessments);
  const completed = subjectWork.filter((w) => w.done).length;

  return (
    <div className="page">
      <PageHeader
        eyebrow={<button type="button" className="back-link" onClick={() => navigate("/subjects")}><Icon name="chevron-left" size={15} /> All subjects</button>}
        title={<span className="title-with-icon"><span className={`subject-icon subject-${subject.color}`}><Icon name={subjectIcon(subject)} size={24} /></span> {subject.name}</span>}
        subtitle={`${open.length} open task${open.length === 1 ? "" : "s"} · ${completed} completed · Grade ${grade} learning material`}
        actions={
          <>
            <Button variant="secondary" icon="pencil" onClick={() => navigate(`/subjects?edit=${subject.id}`)}>Edit</Button>
            <Button icon="plus" onClick={() => navigate(`/work?subject=${subject.id}&new=1`)}>Add task</Button>
          </>
        }
      />

      <div className="subject-detail-stats">
        <Card className="mini-stat-card">
          <span className="mini-stat-label">Open tasks</span>
          <strong>{open.length}</strong>
          <span className="mini-stat-hint">{open.filter((w) => daysUntil(w.due) < 0).length} overdue</span>
        </Card>
        <Card className="mini-stat-card">
          <span className="mini-stat-label">Quiz average</span>
          <strong>{attempts.length ? `${Math.round(attempts.reduce((s, a) => s + a.percent, 0) / attempts.length)}%` : "—"}</strong>
          <span className="mini-stat-hint">{attempts.length} attempt{attempts.length === 1 ? "" : "s"}</span>
        </Card>
        <Card className="mini-stat-card">
          <span className="mini-stat-label">Graded work</span>
          <strong>{gradeInfo.current !== null ? `${gradeInfo.current}%` : "—"}</strong>
          <span className="mini-stat-hint"><button type="button" className="link-btn" onClick={() => navigate("/grades")}>Open tracker</button></span>
        </Card>
      </div>

      <div className="subject-detail-grid">
        <div className="subject-detail-main">
          <Card
            title="Work for this subject"
            subtitle="Homework, revision and tests in date order."
            action={<Button size="sm" variant="ghost" iconAfter="arrow-right" onClick={() => navigate("/work")}>All work</Button>}
          >
            {subjectWork.length ? (
              <ul className="work-rows">
                {subjectWork.map((item) => {
                  return (
                    <li key={item.id} className={`work-row ${item.done ? "is-done" : ""}`}>
                      <button
                        type="button"
                        className={`task-check ${item.done ? "is-checked" : ""}`}
                        aria-label={item.done ? `Mark ${item.title} incomplete` : `Complete ${item.title}`}
                        onClick={() => toggleWork(item.id, !item.done)}
                      >
                        {item.done ? <Icon name="check" size={14} /> : null}
                      </button>
                      <div className="work-row-copy">
                        <strong>{item.title}</strong>
                        <div className="work-row-meta">
                          <Badge tone={item.kind === "test" ? "bad" : item.kind === "revision" ? "info" : "accent"}>
                            {item.kind}
                          </Badge>
                          <span className={daysUntil(item.due) < 0 && !item.done ? "text-danger" : ""}>
                            <Icon name="calendar" size={13} /> {formatDate(item.due)} · {dueLabel(item.due)}
                          </span>
                          <span><Icon name="clock" size={13} /> {item.estimateMin} min</span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                title="No work for this subject yet"
                body="Add homework, a revision task or a test to see it here."
                action={<Button size="sm" icon="plus" onClick={() => navigate(`/work?subject=${subject.id}&new=1`)}>Add task</Button>}
              />
            )}
          </Card>

          <Card
            title="My notes"
            subtitle="Your own notes for this subject, saved with your progress."
            action={<Button size="sm" variant="secondary" icon="plus" onClick={() => setNoteEditor("new")}>Add note</Button>}
          >
            {myNotes.length ? (
              <ul className="personal-note-list">
                {myNotes.map((note) => (
                  <li key={note.id}>
                    <span className="note-icon"><Icon name="pencil" size={17} /></span>
                    <div className="personal-note-copy">
                      <strong>{note.title}</strong>
                      <span>Updated {relativeTime(note.updatedAt)}</span>
                      <p>{note.body}</p>
                    </div>
                    <IconButton icon="pencil" label={`Edit ${note.title}`} size="sm" onClick={() => setNoteEditor(note)} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon="pencil"
                title="No personal notes yet"
                body="Write down a method, a memory hook or something you want to ask about."
                action={<Button size="sm" icon="plus" onClick={() => setNoteEditor("new")}>Add your first note</Button>}
              />
            )}
          </Card>

          <Card
            title={`${subject.name} notes`}
            subtitle={`Grade ${grade} sample notes and worked examples.`}
            action={<Button size="sm" variant="ghost" onClick={() => navigate(`/learning?subject=${subject.id}&tab=notes`)}>Open in Learning</Button>}
          >
            {notes.length ? (
              <div className="note-stack">
                {notes.map((note) => <NoteCard key={note.id} note={note} compact />)}
              </div>
            ) : (
              <EmptyState
                icon="book-open"
                title="No sample notes for this subject"
                body="Sample notes are provided for Mathematics, Science and English. You can still add your own tasks and use the planner."
                action={<Button size="sm" variant="secondary" onClick={() => navigate("/assistant")}>Ask Study Compass</Button>}
              />
            )}
          </Card>
        </div>

        <aside className="subject-detail-aside">
          <Card title="Practise by topic" subtitle="Quizzes save by subject and topic.">
            <div className="topic-practice-list">
              {topics.map((topic) => {
                const topicAttempts = attempts.filter((a) => a.topic === topic);
                const avg = topicAttempts.length
                  ? Math.round(topicAttempts.reduce((sum, a) => sum + a.percent, 0) / topicAttempts.length)
                  : null;
                return (
                  <div className="topic-practice-row" key={topic}>
                    <div>
                      <strong>{topic}</strong>
                      {avg !== null ? <span>{avg}% average · {topicAttempts.length} attempts</span> : <span>Not tried yet</span>}
                    </div>
                    <Button
                      size="sm"
                      variant={avg === null || avg < 70 ? "primary" : "secondary"}
                      icon="play"
                      onClick={() => startQuiz({ subjectId: subject.id, topic, grade, mode: "practice", count: 3 })}
                    >
                      Start
                    </Button>
                  </div>
                );
              })}
              {!topics.length ? <p className="muted-text">Practice questions are available for Math, Science and English. Ask Study Compass to quiz you on your own notes.</p> : null}
            </div>
          </Card>

          <Card title="Flashcards" subtitle="Review decks linked to this subject.">
            {decks.length ? (
              <ul className="mini-list">
                {decks.map((deck) => (
                  <li key={deck.id}>
                    <Icon name="layers" size={16} />
                    <span>{deck.name}</span>
                    <Badge tone={deck.cards.filter((c) => c.status === "review").length ? "warn" : "neutral"}>
                      {deck.cards.length} cards
                    </Badge>
                    <IconButton icon="chevron-right" label={`Study ${deck.name}`} size="sm" onClick={() => navigate(`/learning?subject=${subject.id}&tab=flashcards&deck=${deck.id}`)} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon="layers" title="No decks yet" body="Create a deck in My Learning to remember key facts." action={<Button size="sm" onClick={() => navigate(`/learning?subject=${subject.id}&tab=flashcards`)}>Create deck</Button>} />
            )}
          </Card>

          {gradeInfo.current !== null ? (
            <Card title="Grade at a glance">
              <div className="grade-snapshot">
                <div>
                  <strong>{gradeInfo.current}%</strong>
                  <span>weighted across {assessments.filter((a) => a.score !== null).length} assessments</span>
                </div>
                <Icon name="trophy" size={24} />
              </div>
              <Button size="sm" variant="soft" full onClick={() => navigate("/grades")}>Open Grade Tracker</Button>
            </Card>
          ) : null}
        </aside>
      </div>

      <PersonalNoteModal note={noteEditor} subjectId={subject.id} onClose={() => setNoteEditor(null)} />
    </div>
  );
}

function PersonalNoteModal({
  note,
  subjectId,
  onClose,
}: {
  note: PersonalNote | "new" | null;
  subjectId: string;
  onClose: () => void;
}) {
  const { addPersonalNote, updatePersonalNote, deletePersonalNote, state } = useStore();
  const existing = note && note !== "new" ? note : null;
  const subject = state.subjects.find((s) => s.id === subjectId);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [body, setBody] = useState(existing?.body ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!note) return;
    setTitle(existing?.title ?? "");
    setBody(existing?.body ?? "");
    setConfirmDelete(false);
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note]);

  const save = () => {
    if (!title.trim()) {
      setError("Give your note a title.");
      return;
    }
    if (existing) updatePersonalNote(existing.id, { title: title.trim(), body: body.trim() });
    else addPersonalNote({ subjectId, title, body });
    onClose();
  };

  return (
    <Modal
      open={note !== null}
      onClose={onClose}
      title={existing ? "Edit note" : "Add a personal note"}
      subtitle={`${subject?.name ?? "Subject"} · visible only to you`}
      icon="pencil"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button icon="check" onClick={save}>{existing ? "Save note" : "Add note"}</Button>
        </>
      }
    >
      <div className="form">
        <Field label="Title" htmlFor="personal-note-title">
          <input
            id="personal-note-title"
            className="input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. My fraction checklist"
            maxLength={80}
            autoFocus
          />
        </Field>
        <Field label="Note" htmlFor="personal-note-body" hint="Methods, memory hooks, questions for your teacher — anything that helps.">
          <textarea
            id="personal-note-body"
            className="input textarea"
            rows={6}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={4000}
          />
        </Field>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        {existing ? (
          <div className="danger-zone">
            {!confirmDelete ? (
              <button type="button" className="link-btn link-danger" onClick={() => setConfirmDelete(true)}>
                <Icon name="trash" size={14} /> Delete this note
              </button>
            ) : (
              <Callout tone="warn" icon="alert" title="Delete this note?">
                <div className="inline-actions">
                  <Button size="sm" variant="secondary" onClick={() => setConfirmDelete(false)}>Keep note</Button>
                  <Button size="sm" variant="danger" onClick={() => { deletePersonalNote(existing.id); onClose(); }}>Delete</Button>
                </div>
              </Callout>
            )}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
