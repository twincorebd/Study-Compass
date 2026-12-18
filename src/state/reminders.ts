import { useEffect } from "react";
import { useStore } from "./store";
import { daysUntil, reminderFireAt } from "../lib/date";
import { showBrowserNotification } from "../lib/notifications";
import { playSound } from "../lib/sound";

/**
 * Checks scheduled test reminders while the app is open. Fire times are always
 * derived from the test date, so editing a test automatically moves its reminders.
 */
export function useReminderEngine() {
  const { state, activeProfile, logReminder, toast } = useStore();

  useEffect(() => {
    if (!activeProfile) return;

    const profileId = activeProfile.id;

    const check = () => {
      const now = Date.now();
      for (const reminder of state.reminders) {
        if (reminder.profileId !== profileId || !reminder.enabled) continue;
        const work = state.work.find((w) => w.id === reminder.workId);
        if (!work || work.done) continue;
        const fire = reminderFireAt(work.due, reminder.leadDays, reminder.time);
        const diff = now - fire.getTime();
        if (diff < 0 || diff > 6 * 60 * 60 * 1000) continue;
        const already = state.reminderLog.some(
          (entry) => entry.reminderId === reminder.id && entry.fireAt === fire.toISOString(),
        );
        if (already) continue;

        const when =
          reminder.leadDays === 0
            ? "today"
            : reminder.leadDays === 1
              ? "tomorrow"
              : `in ${reminder.leadDays} days`;
        const label = `${work.title} — ${reminder.leadDays === 0 ? "on the day" : `${reminder.leadDays} day${reminder.leadDays === 1 ? "" : "s"} before`}`;
        const shown =
          activeProfile.settings.notifications.browser &&
          showBrowserNotification(
            "Study Compass reminder",
            `${work.title} is ${when}. ${work.estimateMin} min is enough to prepare.`,
            `study-compass-${reminder.id}-${fire.getTime()}`,
          );
        logReminder({
          profileId,
          reminderId: reminder.id,
          workId: work.id,
          label,
          fireAt: fire.toISOString(),
          firedAt: new Date().toISOString(),
          channel: shown ? "browser" : "in-app",
        });
        playSound("alarm");
        toast(`Reminder: ${work.title} is ${when}`, "warn");
      }

      // Parent-owned "upcoming tests" preference: one nudge per test when it is
      // within two days, stored in the parent's own reminder log.
      if (
        activeProfile.role === "parent" &&
        activeProfile.settings.notifications.tests &&
        activeProfile.linkedStudentId
      ) {
        const linkedId = activeProfile.linkedStudentId;
        const nearTests = state.work.filter(
          (w) =>
            w.kind === "test" &&
            !w.done &&
            (w.studentId === linkedId || w.studentId === null) &&
            daysUntil(w.due) >= 0 &&
            daysUntil(w.due) <= 2,
        );
        for (const test of nearTests) {
          const alertId = `parent-test-${test.id}`;
          if (state.reminderLog.some((entry) => entry.profileId === profileId && entry.reminderId === alertId)) continue;
          const when = daysUntil(test.due) === 0 ? "today" : daysUntil(test.due) === 1 ? "tomorrow" : "in 2 days";
          const shown =
            activeProfile.settings.notifications.browser &&
            showBrowserNotification("Study Compass · parent alert", `${test.title} is ${when}.`, `study-compass-${alertId}`);
          logReminder({
            profileId,
            reminderId: alertId,
            workId: test.id,
            label: `${test.title} — parent alert (2 days before)`,
            fireAt: new Date().toISOString(),
            firedAt: new Date().toISOString(),
            channel: shown ? "browser" : "in-app",
          });
          playSound("alarm");
          toast(`Parent alert: ${test.title} is ${when}`, "warn");
        }
      }
    };

    check();
    const interval = window.setInterval(check, 20_000);
    return () => window.clearInterval(interval);
  }, [state.reminders, state.work, state.reminderLog, activeProfile, logReminder, toast]);
}
