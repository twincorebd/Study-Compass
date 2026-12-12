import { useEffect, useMemo, useState } from "react";
import { useStore } from "../../state/store";
import {
  PageHeader, Card, Button, Badge, Modal, Field, Segmented, EmptyState, IconButton, Callout, Checkbox,
} from "../../components/ui";
import { Icon } from "../../components/Icon";
import { navigate, useRoute } from "../../app/router";
import { subjectIcon } from "../../lib/subjects";
import {
  addDays, combineDateTime, dateInputValue, daysUntil, dueLabel, formatDate, formatTime,
  humanDuration, isOverdue, localTimeInput, timeInputValue, toDayKey,
} from "../../lib/date";
import { topicsFor } from "../../data/curriculum";
import type { Grade, Priority, WorkItem, WorkKind } from "../../types";

type StatusFilter = "open" | "overdue" | "week" | "done" | "all";

const KIND_LABEL: Record<WorkKind, string> = { homework: "Homework", revision: "Revision", test: "Test" };

export function WorkPage() {
  const { activeProfile, state, toggleWork } = useStore();
  const route = useRoute();
  const [kindFilter, setKindFilter] = useState<"all" | WorkKind>("all");
  const [status, setStatus] = useState<StatusFilter>("open");
  const [view, setView] = useState<"list" | "calendar">("list");
  const [monthCursor, setMonthCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState(() => toDayKey(new Date()));
  const [modalOpen, setModalOpen] = useState(route.query.get("new") === "1");
  const [editing, setEditing] = useState<WorkItem | null>(null);
  const [defaultKind, setDefaultKind] = useState<WorkKind>("homework");
  const [defaultSubject, setDefaultSubject] = useState(route.query.get("subject") ?? "");

  if (!activeProfile) return null;
  const grade = (activeProfile.grade ?? 7) as Grade;

  const mine = useMemo(
    () =>
      state.work
        .filter((w) => w.studentId === activeProfile.id || w.studentId === null)
        .sort((a, b) => +new Date(a.due) - +new Date(b.due)),
    [state.work, activeProfile.id],
  );

  const filtered = mine.filter((w) => {
    if (kindFilter !== "all" && w.kind !== kindFilter) return false;
    if (status === "open") return !w.done;
    if (status === "overdue") return !w.done && isOverdue(w.due);
    if (status === "week") return !w.done && daysUntil(w.due) <= 7 && daysUntil(w.due) >= 0;
    if (status === "done") return w.done;
    return true;
  });

  const overdue = mine.filter((w) => !w.done && isOverdue(w.due));
  const open = mine.filter((w) => !w.done);
  const dueToday = open.filter((w) => daysUntil(w.due) === 0);

  const openAdd = (kind: WorkKind = "homework") => {
    setEditing(null);
    setDefaultKind(kind);
    setDefaultSubject(route.query.get("subject") ?? "");
    setModalOpen(true);
  };

  const openEdit = (item: WorkItem) => {
    setEditing(item);
    setModalOpen(true);
  };

  const groups: { kind: WorkKind; items: WorkItem[] }[] = (["homework", "revision", "test"] as WorkKind[]).map((kind) => ({
    kind,
    items: filtered.filter((w) => w.kind === kind),
  }));

  return (
    <div className="page">
      <PageHeader
        eyebrow="Stay on top"
        title="My Work"
        subtitle="All your homework, revision and tests in one place."
        actions={
          <>
            <Button variant="secondary" icon="bell" onClick={() => navigate("/reminders")}>Test reminders</Button>
            <Button icon="plus" onClick={() => openAdd("homework")}>Add task</Button>
          </>
        }
      />

      <div className="work-summary">
        <div className="work-summary-item"><span>Open</span><strong>{open.length}</strong></div>
        <div className="work-summary-item"><span>Overdue</span><strong className={overdue.length ? "text-danger" : ""}>{overdue.length}</strong></div>
        <div className="work-summary-item"><span>Due today</span><strong>{dueToday.length}</strong></div>
        <div className="work-summary-item"><span>Tests</span><strong>{open.filter((w) => w.kind === "test").length}</strong></div>
        <div className="work-summary-item"><span>Planned effort</span><strong>{humanDuration(open.reduce((sum, w) => sum + w.estimateMin, 0))}</strong></div>
      </div>

      {overdue.length ? (
        <Callout tone="warn" icon="alert" title={`${overdue.length} overdue item${overdue.length === 1 ? "" : "s"}`}>
          <p>{overdue.slice(0, 3).map((w) => w.title).join(" · ")}{overdue.length > 3 ? ` and ${overdue.length - 3} more` : ""}. Clearing one small task still counts.</p>
        </Callout>
      ) : null}

      <div className="work-toolbar">
        <Segmented<"all" | WorkKind>
          label="Filter by work type"
          value={kindFilter}
          onChange={setKindFilter}
          options={[
            { value: "all", label: "All types" },
            { value: "homework", label: "Homework" },
            { value: "revision", label: "Revision" },
            { value: "test", label: "Tests" },
          ]}
        />
        <div className="work-toolbar-right">
          <label className="select-inline">
            <Icon name="filter" size={15} />
            <span className="sr-only">Filter by status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)}>
              <option value="open">Open items</option>
              <option value="overdue">Overdue</option>
              <option value="week">Next 7 days</option>
              <option value="done">Completed</option>
              <option value="all">Everything</option>
            </select>
          </label>
          <Segmented<"list" | "calendar">
            label="Work view"
            value={view}
            onChange={setView}
            options={[
              { value: "list", label: "List", icon: "list" },
              { value: "calendar", label: "Calendar", icon: "calendar" },
            ]}
          />
        </div>
      </div>

      {view === "calendar" ? (
        <WorkCalendar
          items={filtered}
          cursor={monthCursor}
          onCursorChange={setMonthCursor}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
          onEdit={openEdit}
          onToggle={toggleWork}
          onAdd={() => openAdd()}
        />
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon="check-square"
            title={status === "done" ? "Nothing completed yet" : "Nothing here"}
            body={status === "done" ? "Complete a task and it will appear here with its date." : "Try another filter, or add homework, revision or a test."}
            action={<Button icon="plus" onClick={() => openAdd()}>Add a task</Button>}
          />
        </Card>
      ) : (
        <div className="work-groups">
          {groups.filter((group) => group.items.length).map((group) => (
            <Card
              key={group.kind}
              title={<span className="work-group-title"><Icon name={group.kind === "test" ? "clipboard" : group.kind === "revision" ? "book-open" : "book"} size={18} /> {KIND_LABEL[group.kind]} <span className="count-pill">{group.items.length}</span></span>}
              action={group.kind === "test" ? <Button size="sm" variant="ghost" icon="plus" onClick={() => openAdd("test")}>Add test</Button> : null}
              className="work-group"
            >
              <ul className="work-list">
                {group.items.map((item) => {
                  const subject = state.subjects.find((s) => s.id === item.subjectId);
                  const reminders = state.reminders.filter((r) => r.workId === item.id && r.profileId === activeProfile.id);
                  return (
                    <li key={item.id} className={`work-item ${item.done ? "is-done" : ""} ${!item.done && isOverdue(item.due) ? "is-overdue" : ""}`}>
                      <button
                        type="button"
                        className={`task-check ${item.done ? "is-checked" : ""}`}
                        aria-label={item.done ? `Mark ${item.title} as not done` : `Mark ${item.title} as done`}
                        onClick={() => toggleWork(item.id, !item.done)}
                      >
                        {item.done ? <Icon name="check" size={14} /> : null}
                      </button>
                      <span className={`work-kind-icon subject-${subject?.color ?? "indigo"}`}>
                        <Icon name={subjectIcon(subject)} size={18} />
                      </span>
                      <div className="work-copy">
                        <div className="work-title-row">
                          <strong>{item.title}</strong>
                        </div>
                        <div className="work-meta">
                          <span className={`subject-tag subject-${subject?.color ?? "indigo"}`}>{subject?.name ?? "Subject"}</span>
                          <span className={!item.done && isOverdue(item.due) ? "text-danger" : ""}>
                            <Icon name="calendar" size={13} /> {formatDate(item.due)} · {dueLabel(item.due)}
                          </span>
                          <span><Icon name="clock" size={13} /> {item.estimateMin} min</span>
                          <span className={`priority priority-${item.priority}`}>{item.priority}</span>
                          {item.kind === "test" && reminders.length ? (
                            <span className="reminder-tag"><Icon name="bell" size={12} /> {reminders.length} reminder{reminders.length === 1 ? "" : "s"}</span>
                          ) : null}
                        </div>
                        {item.notes ? <p className="work-notes">{item.notes}</p> : null}
                      </div>
                      <div className="work-actions">
                        {item.kind === "test" ? (
                          <IconButton icon="bell" label={`Manage reminders for ${item.title}`} size="sm" onClick={() => navigate("/reminders")} />
                        ) : null}
                        <IconButton
                          icon="pencil"
                          label={`Edit ${item.title}`}
                          size="sm"
                          onClick={() => openEdit(item)}
                        />
                        <IconButton
                          icon="trash"
                          label={`Edit or delete ${item.title}`}
                          size="sm"
                          variant="danger"
                          onClick={() => openEdit(item)}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit work" : "Add work"}
        subtitle={editing ? "Changes save immediately and update your planner." : "Homework, revision or a test — with a reminder if you need one."}
        icon={editing ? "pencil" : "plus"}
        size="lg"
      >
        <WorkForm
          initial={editing}
          defaultKind={defaultKind}
          defaultSubject={defaultSubject}
          grade={grade}
          onDone={() => setModalOpen(false)}
        />
      </Modal>
    </div>
  );
}

function WorkCalendar({
  items,
  cursor,
  onCursorChange,
  selectedDay,
  onSelectDay,
  onEdit,
  onToggle,
  onAdd,
}: {
  items: WorkItem[];
  cursor: Date;
  onCursorChange: (date: Date) => void;
  selectedDay: string;
  onSelectDay: (day: string) => void;
  onEdit: (item: WorkItem) => void;
  onToggle: (id: string, done?: boolean) => void;
  onAdd: () => void;
}) {
  const { state } = useStore();
  const byDay = new Map<string, WorkItem[]>();
  for (const item of items) {
    const key = toDayKey(item.due);
    byDay.set(key, [...(byDay.get(key) ?? []), item]);
  }

  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const gridStart = addDays(first, -offset);
  const days = Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
  const todayKey = toDayKey(new Date());
  const selectedItems = byDay.get(selectedDay) ?? [];
  const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(cursor);
  const dayLabel = formatDate(selectedDay, { weekday: "long", day: "numeric", month: "long" });

  return (
    <Card className="work-calendar-card">
      <div className="calendar-toolbar">
        <div className="calendar-nav">
          <IconButton
            icon="chevron-left"
            label="Previous month"
            size="sm"
            variant="secondary"
            onClick={() => onCursorChange(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
          />
          <strong aria-live="polite">{monthLabel}</strong>
          <IconButton
            icon="chevron-right"
            label="Next month"
            size="sm"
            variant="secondary"
            onClick={() => onCursorChange(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
          />
        </div>
        <div className="calendar-toolbar-actions">
          <Button
            size="sm"
            variant="secondary"
            icon="calendar"
            onClick={() => {
              const now = new Date();
              onCursorChange(new Date(now.getFullYear(), now.getMonth(), 1));
              onSelectDay(toDayKey(now));
            }}
          >
            Today
          </Button>
          <Button size="sm" icon="plus" onClick={onAdd}>Add task</Button>
        </div>
      </div>

      <div className="calendar-weekdays" aria-hidden="true">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span key={day}>{day}</span>)}
      </div>

      <div className="calendar-grid" role="grid" aria-label={`Work calendar for ${monthLabel}`}>
        {days.map((day) => {
          const key = toDayKey(day);
          const dayItems = byDay.get(key) ?? [];
          const outside = day.getMonth() !== cursor.getMonth();
          return (
            <button
              type="button"
              role="gridcell"
              key={key}
              className={`calendar-day ${outside ? "is-outside" : ""} ${key === todayKey ? "is-today" : ""} ${key === selectedDay ? "is-selected" : ""} ${dayItems.length ? "has-items" : ""}`}
              onClick={() => onSelectDay(key)}
              aria-label={`${formatDate(day, { weekday: "long", day: "numeric", month: "long" })} — ${dayItems.length} item${dayItems.length === 1 ? "" : "s"}`}
              aria-selected={key === selectedDay}
            >
              <span className="calendar-day-number">{day.getDate()}</span>
              <span className="calendar-dots">
                {dayItems.slice(0, 4).map((item) => {
                  const subject = state.subjects.find((s) => s.id === item.subjectId);
                  return <span key={item.id} className={`calendar-dot subject-${subject?.color ?? "indigo"} ${item.done ? "is-done" : ""}`} />;
                })}
              </span>
              {dayItems.length ? (
                <span className="calendar-count">{dayItems.length} item{dayItems.length === 1 ? "" : "s"}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="calendar-agenda">
        <div className="calendar-agenda-head">
          <div>
            <strong>{dayLabel}</strong>
            <span>{selectedItems.length ? `${selectedItems.length} item${selectedItems.length === 1 ? "" : "s"} scheduled` : "Nothing scheduled"}</span>
          </div>
          <Button size="sm" variant="secondary" icon="plus" onClick={onAdd}>Add on another day</Button>
        </div>
        {selectedItems.length ? (
          <ul className="calendar-agenda-list">
            {selectedItems.map((item) => {
              const subject = state.subjects.find((s) => s.id === item.subjectId);
              return (
                <li key={item.id} className={item.done ? "is-done" : ""}>
                  <button
                    type="button"
                    className={`task-check ${item.done ? "is-checked" : ""}`}
                    aria-label={item.done ? `Mark ${item.title} as not done` : `Mark ${item.title} as done`}
                    onClick={() => onToggle(item.id, !item.done)}
                  >
                    {item.done ? <Icon name="check" size={14} /> : null}
                  </button>
                  <span className={`work-kind-icon subject-${subject?.color ?? "indigo"}`}>
                    <Icon name={subjectIcon(subject)} size={16} />
                  </span>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{subject?.name} · {formatTime(item.due)} · {KIND_LABEL[item.kind]} · {item.estimateMin} min</span>
                  </div>
                  <Badge tone={item.kind === "test" ? "bad" : item.kind === "revision" ? "info" : "accent"}>{item.kind}</Badge>
                  <IconButton icon="pencil" label={`Edit ${item.title}`} size="sm" onClick={() => onEdit(item)} />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="calendar-empty">
            <Icon name="calendar" size={18} />
            <span>No work due on this day. Pick another day or add a task.</span>
          </div>
        )}
      </div>
    </Card>
  );
}

export function WorkForm({
  initial,
  defaultKind,
  defaultSubject,
  grade,
  onDone,
}: {
  initial: WorkItem | null;
  defaultKind: WorkKind;
  defaultSubject: string;
  grade: Grade;
  onDone: () => void;
}) {
  const { state, activeProfile, addWork, updateWork, deleteWork, addReminder } = useStore();
  const subjects = state.subjects;
  const [kind, setKind] = useState<WorkKind>(initial?.kind ?? defaultKind);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [subjectId, setSubjectId] = useState(initial?.subjectId || defaultSubject || subjects[0]?.id || "");
  const [dueDate, setDueDate] = useState(() => {
    if (initial) return dateInputValue(initial.due);
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return dateInputValue(d.toISOString());
  });
  const [dueTime, setDueTime] = useState(initial ? timeInputValue(initial.due) : "17:00");
  const [estimate, setEstimate] = useState(initial?.estimateMin ?? 30);
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? "medium");
  const [topic, setTopic] = useState(initial?.topic ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [addReminderFlag, setAddReminderFlag] = useState(kind === "test" && !initial);
  const [leadDays, setLeadDays] = useState(1);
  const [reminderTime, setReminderTime] = useState("18:00");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  const existingReminders = initial ? state.reminders.filter((r) => r.workId === initial.id) : [];
  const topics = subjectId ? topicsFor(grade, subjectId) : [];

  useEffect(() => {
    if (kind === "test" && !initial) setAddReminderFlag(true);
  }, [kind, initial]);

  const save = () => {
    if (!title.trim()) {
      setError("Give this work a title.");
      return;
    }
    if (!subjectId) {
      setError("Choose a subject.");
      return;
    }
    setError("");
    const due = combineDateTime(dueDate, dueTime);
    const payload = {
      title: title.trim(),
      subjectId,
      kind,
      due,
      estimateMin: Math.max(5, Math.min(240, Number(estimate) || 30)),
      priority,
      notes: notes.trim(),
      topic: topic || undefined,
    };
    if (initial) {
      updateWork(initial.id, payload);
    } else if (activeProfile) {
      const id = addWork({
        ...payload,
        studentId: activeProfile.id,
        createdBy: "student",
      });
      if (kind === "test" && addReminderFlag) {
        addReminder({
          profileId: activeProfile.id,
          workId: id,
          leadDays,
          time: reminderTime || localTimeInput(),
          enabled: true,
        });
      }
    }
    onDone();
  };

  return (
    <div className="form work-form">
      <Segmented<WorkKind>
        label="Work type"
        value={kind}
        onChange={setKind}
        options={[
          { value: "homework", label: "Homework", icon: "book" },
          { value: "revision", label: "Revision", icon: "book-open" },
          { value: "test", label: "Test", icon: "clipboard" },
        ]}
      />

      <Field label="Title" htmlFor="work-title">
        <input
          id="work-title"
          className="input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={kind === "test" ? "e.g. Science: Ecosystems Test" : kind === "revision" ? "e.g. Revise fractions" : "e.g. English paragraph draft"}
          maxLength={90}
          autoFocus
        />
      </Field>

      <div className="field-row">
        <Field label="Subject" htmlFor="work-subject">
          <select id="work-subject" className="input" value={subjectId} onChange={(event) => { setSubjectId(event.target.value); setTopic(""); }}>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Priority" htmlFor="work-priority">
          <select id="work-priority" className="input" value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </Field>
      </div>

      <div className="field-row">
        <Field label="Due date" htmlFor="work-date">
          <input id="work-date" type="date" className="input" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        </Field>
        <Field label="Due time" htmlFor="work-time">
          <input id="work-time" type="time" className="input" value={dueTime} onChange={(event) => setDueTime(event.target.value)} />
        </Field>
        <Field label="Est. study time" hint="Minutes" htmlFor="work-estimate">
          <input
            id="work-estimate"
            type="number"
            min={5}
            max={240}
            step={5}
            className="input"
            value={estimate}
            onChange={(event) => setEstimate(Number(event.target.value))}
          />
        </Field>
      </div>

      {topics.length ? (
        <Field label="Topic (optional)" hint="Links this work to notes and practice suggestions.">
          <select className="input" value={topic} onChange={(event) => setTopic(event.target.value)}>
            <option value="">General / not sure</option>
            {topics.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </Field>
      ) : null}

      <Field label="Notes (optional)" htmlFor="work-notes">
        <textarea
          id="work-notes"
          className="input textarea"
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="What exactly needs doing?"
          maxLength={500}
        />
      </Field>

      {kind === "test" ? (
        <div className="reminder-form">
          <div className="reminder-form-head">
            <span><Icon name="bell" size={17} /> Test reminder</span>
            {existingReminders.length ? <Badge tone="good">{existingReminders.length} already set</Badge> : null}
          </div>
          {existingReminders.length ? (
            <p className="field-hint">This test already has reminders. Manage them on the Test Reminders page.</p>
          ) : (
            <>
              <Checkbox
                checked={addReminderFlag}
                onChange={setAddReminderFlag}
                label="Add a reminder when I save"
                description="You can add more than one reminder later."
              />
              {addReminderFlag ? (
                <div className="field-row">
                  <Field label="Lead time">
                    <select className="input" value={leadDays} onChange={(event) => setLeadDays(Number(event.target.value))}>
                      <option value={0}>On the day</option>
                      <option value={1}>1 day before</option>
                      <option value={2}>2 days before</option>
                      <option value={3}>3 days before</option>
                      <option value={7}>1 week before</option>
                    </select>
                  </Field>
                  <Field label="Local time" hint="Reminder fires at this time, before the test.">
                    <input type="time" className="input" value={reminderTime} onChange={(event) => setReminderTime(event.target.value)} />
                  </Field>
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <div className="modal-form-actions">
        <Button variant="secondary" onClick={onDone}>Cancel</Button>
        <Button icon="check" onClick={save}>{initial ? "Save changes" : "Add work"}</Button>
      </div>

      {initial ? (
        <div className="danger-zone">
          {!confirmDelete ? (
            <button type="button" className="link-btn link-danger" onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" size={14} /> Delete this work
            </button>
          ) : (
            <Callout tone="warn" icon="alert" title="Delete this work?">
              <p>This removes “{initial.title}” and its reminders. Completed study time stays in Progress.</p>
              <div className="inline-actions">
                <Button size="sm" variant="secondary" onClick={() => setConfirmDelete(false)}>Keep it</Button>
                <Button size="sm" variant="danger" onClick={() => { deleteWork(initial.id); onDone(); }}>Delete</Button>
              </div>
            </Callout>
          )}
        </div>
      ) : null}
    </div>
  );
}
