import { useState } from "react";
import { useStore } from "../../state/store";
import { PageHeader, Card, Button, Badge, EmptyState, IconButton, Callout, Toggle } from "../../components/ui";
import { Icon } from "../../components/Icon";
import { navigate } from "../../app/router";
import { formatDate, formatDateTime, formatTime, isOverdue, reminderFireAt, relativeTime, daysUntil } from "../../lib/date";
import {
  notificationPermission,
  requestNotificationPermission,
  type PermissionState,
} from "../../lib/notifications";

const LEAD_OPTIONS = [
  { value: 0, label: "On the day" },
  { value: 1, label: "1 day before" },
  { value: 2, label: "2 days before" },
  { value: 3, label: "3 days before" },
  { value: 7, label: "1 week before" },
];

export function RemindersPage() {
  const { activeProfile, state, updateReminder, deleteReminder, addReminder, updateSettings, toast } = useStore();
  const [permission, setPermission] = useState<PermissionState>(() => notificationPermission());

  if (!activeProfile) return null;

  const tests = state.work
    .filter(
      (w) =>
        (w.studentId === activeProfile.id || w.studentId === null) &&
        w.kind === "test" &&
        !w.done &&
        daysUntil(w.due) >= -1,
    )
    .sort((a, b) => +new Date(a.due) - +new Date(b.due));

  const reminders = state.reminders.filter((r) => r.profileId === activeProfile.id);
  const history = state.reminderLog
    .filter((entry) => entry.profileId === activeProfile.id)
    .sort((a, b) => +new Date(b.firedAt) - +new Date(a.firedAt));

  const now = Date.now();
  const nextFires = reminders
    .filter((r) => r.enabled)
    .map((reminder) => {
      const work = state.work.find((w) => w.id === reminder.workId);
      if (!work) return null;
      const fire = reminderFireAt(work.due, reminder.leadDays, reminder.time);
      return { reminder, work, fire };
    })
    .filter((entry): entry is { reminder: (typeof reminders)[number]; work: (typeof state.work)[number]; fire: Date } => Boolean(entry))
    .filter((entry) => entry.fire.getTime() > now - 6 * 60 * 60 * 1000)
    .sort((a, b) => a.fire.getTime() - b.fire.getTime());

  const localTime = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date());

  const enableBrowser = async () => {
    if (activeProfile.settings.notifications.browser) {
      updateSettings({ notifications: { ...activeProfile.settings.notifications, browser: false } });
      toast("Browser alerts turned off. In-app reminders still run.");
      return;
    }
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === "granted") {
      updateSettings({ notifications: { ...activeProfile.settings.notifications, browser: true } });
      toast("Browser alerts enabled", "success");
    } else if (result === "denied") {
      toast("Browser alerts blocked. In-app reminders still work.", "warn");
    } else if (result === "unsupported") {
      toast("This browser does not support notifications. In-app reminders still work.", "warn");
    }
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Never miss a test"
        title="Test Reminders"
        subtitle="Keep track of upcoming tests and get a nudge at a time that suits you."
        actions={<Badge tone="info" icon="clock">Local time: {localTime}</Badge>}
      />

      <div className="reminder-top-grid">
        <Card className="reminders-browser">
          <div className="reminder-browser-row">
            <span className={`permission-dot ${activeProfile.settings.notifications.browser ? "is-on" : ""}`} />
            <div>
              <strong>Browser notifications</strong>
              <p>
                {permission === "granted"
                  ? "Allowed. Alerts can fire while this tab is open."
                  : permission === "denied"
                    ? "Blocked in browser settings — in-app reminders still appear."
                    : permission === "unsupported"
                      ? "Not supported in this browser — in-app reminders still appear."
                      : "Ask your browser for permission to show reminders outside this tab."}
              </p>
            </div>
            <Button
              size="sm"
              variant={activeProfile.settings.notifications.browser ? "secondary" : "primary"}
              icon="bell"
              onClick={enableBrowser}
              disabled={permission === "unsupported"}
            >
              {activeProfile.settings.notifications.browser ? "Turn off" : "Enable"}
            </Button>
          </div>
          <p className="field-hint">
            In-app reminders always appear while Study Compass is open. Browser alerts can only fire while the app is open in a tab.
          </p>
        </Card>

        <Card className="next-reminder-card">
          <span className="mini-stat-label"><Icon name="bell" size={14} /> Next reminder</span>
          {nextFires.length ? (
            <>
              <strong className="next-fire-title">{nextFires[0].work.title}</strong>
              <p>{formatDateTime(nextFires[0].fire)}</p>
              <span className="next-fire-sub">
                {nextFires[0].reminder.leadDays === 0 ? "On test day" : `${nextFires[0].reminder.leadDays} day${nextFires[0].reminder.leadDays === 1 ? "" : "s"} before`} · {nextFires[0].reminder.time}
              </span>
            </>
          ) : (
            <p className="muted-text">No reminders scheduled yet. Add one below.</p>
          )}
        </Card>
      </div>

      <Card
        title="Upcoming tests"
        subtitle="Turn reminders on or off per test. Test date changes update these reminders automatically."
        action={<Button size="sm" variant="secondary" icon="plus" onClick={() => navigate("/work?new=1")}>Add a test</Button>}
      >
        {tests.length ? (
          <ul className="reminder-tests">
            {tests.map((test) => {
              const testReminders = reminders
                .filter((r) => r.workId === test.id)
                .sort((a, b) => b.leadDays - a.leadDays);
              const subject = state.subjects.find((s) => s.id === test.subjectId);
              return (
                <li key={test.id} className="reminder-test">
                  <div className="reminder-test-head">
                    <span className={`subject-icon subject-${subject?.color ?? "indigo"}`}>
                      <Icon name="clipboard" size={20} />
                    </span>
                    <div className="reminder-test-copy">
                      <strong>{test.title}</strong>
                      <span>{subject?.name} · {formatDate(test.due)} at {formatTime(test.due)}
                        {isOverdue(test.due) ? " · test date passed" : ` · in ${daysUntil(test.due)} days`}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() =>
                        addReminder({
                          profileId: activeProfile.id,
                          workId: test.id,
                          leadDays: 1,
                          time: "18:00",
                          enabled: true,
                        })
                      }
                    >
                      <Icon name="plus" size={14} /> Add reminder
                    </button>
                  </div>

                  {testReminders.length ? (
                    <ul className="reminder-rules">
                      {testReminders.map((reminder) => {
                        const fire = reminderFireAt(test.due, reminder.leadDays, reminder.time);
                        const hasPassed = fire.getTime() < now - 6 * 60 * 60 * 1000;
                        return (
                          <li key={reminder.id} className={`reminder-rule ${reminder.enabled ? "" : "is-off"}`}>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={reminder.enabled}
                              aria-label={`Reminder ${reminder.enabled ? "on" : "off"} for ${test.title}`}
                              className={`switch switch-sm ${reminder.enabled ? "is-on" : ""}`}
                              onClick={() => updateReminder(reminder.id, { enabled: !reminder.enabled })}
                            >
                              <span className="switch-knob" />
                            </button>
                            <div className="reminder-rule-fields">
                              <label>
                                <span className="sr-only">Lead time</span>
                                <select
                                  className="input input-sm"
                                  value={reminder.leadDays}
                                  onChange={(event) => updateReminder(reminder.id, { leadDays: Number(event.target.value) })}
                                  disabled={!reminder.enabled}
                                >
                                  {LEAD_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                  ))}
                                </select>
                              </label>
                              <label className="reminder-time">
                                <span className="sr-only">Reminder time</span>
                                <input
                                  type="time"
                                  className="input input-sm"
                                  value={reminder.time}
                                  onChange={(event) => updateReminder(reminder.id, { time: event.target.value })}
                                  disabled={!reminder.enabled}
                                />
                              </label>
                              <span className={`reminder-fire ${hasPassed ? "is-passed" : ""}`}>
                                <Icon name="clock" size={13} />
                                {hasPassed ? "Scheduled time passed" : `Fires ${formatDateTime(fire)}`}
                              </span>
                            </div>
                            <IconButton icon="trash" label="Delete reminder" size="sm" variant="danger" onClick={() => deleteReminder(reminder.id)} />
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="reminder-empty">No reminders yet. Add one to get a nudge before this test.</p>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon="bell"
            title="No upcoming tests"
            body="When you add a test in My Work, you can schedule one or more reminders here."
            action={<Button icon="plus" onClick={() => navigate("/work?new=1")}>Add a test</Button>}
          />
        )}
      </Card>

      <div className="reminder-bottom-grid">
        <Card title="Reminder history" subtitle="In-app reminders that have fired, newest first.">
          {history.length ? (
            <ul className="history-list">
              {history.map((entry) => (
                <li key={entry.id}>
                  <span className={`activity-icon ${entry.channel === "browser" ? "activity-quiz" : "activity-task"}`}>
                    <Icon name="bell" size={15} />
                  </span>
                  <div>
                    <strong>{entry.label}</strong>
                    <span>{relativeTime(entry.firedAt)} · fired {formatDateTime(entry.fireAt)} · {entry.channel === "browser" ? "browser + in-app" : "in-app"}</span>
                  </div>
                  <button type="button" className="link-btn" onClick={() => navigate("/work")}>Open work</button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">No reminders have fired yet. Your history will appear here.</p>
          )}
        </Card>

        <Card title="How reminders work" className="reminder-help">
          <ol className="number-list">
            <li>Reminders are linked to a test date, so if the date moves they move automatically.</li>
            <li>Choose any number of reminders per test — for example 1 week before and the evening before.</li>
            <li>In-app reminders appear while Study Compass is open. Browser alerts need permission and an open tab.</li>
            <li>Every fired reminder is kept in the history above.</li>
          </ol>
          <Callout tone="info" icon="lightbulb">
            For a test at 9:00 AM, a reminder “1 day before at 6:00 PM” fires at 6:00 PM the evening before.
          </Callout>
          <Toggle
            checked={activeProfile.settings.notifications.tests}
            onChange={(tests) => updateSettings({ notifications: { ...activeProfile.settings.notifications, tests } })}
            label="Test notification tips"
            description="Occasional suggestions in your dashboard about upcoming tests."
          />
        </Card>
      </div>
    </div>
  );
}
