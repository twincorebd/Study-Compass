import { useEffect, useState } from "react";
import { useStore } from "../state/store";
import { Button } from "./ui";
import {
  notificationPermission, requestNotificationPermission, showBrowserNotification, type PermissionState,
} from "../lib/notifications";

/**
 * The browser-alert switch, shared by Settings, Test Reminders and the parent
 * Reminders page.
 *
 * Two things must both be true for an alert to appear: the browser allows
 * notifications for this site, and this profile has browser alerts turned on.
 * The status line and the dot reflect both, so "Allowed" is never shown while
 * the profile's own switch is off.
 */
export function BrowserAlerts() {
  const { activeProfile, updateSettings, toast } = useStore();
  const [permission, setPermission] = useState<PermissionState>(() => notificationPermission());

  // The permission can change in the browser's site settings while the app is open.
  useEffect(() => {
    const sync = () => setPermission(notificationPermission());
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    let status: PermissionStatus | null = null;
    navigator.permissions
      ?.query({ name: "notifications" })
      .then((result) => {
        status = result;
        result.onchange = sync;
      })
      .catch(() => undefined);
    return () => {
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
      if (status) status.onchange = null;
    };
  }, []);

  if (!activeProfile) return null;
  const notifications = activeProfile.settings.notifications;
  const setBrowser = (browser: boolean) => updateSettings({ notifications: { ...notifications, browser } });
  const on = notifications.browser && permission === "granted";

  const sendTest = (title: string) => {
    const shown = showBrowserNotification(title, "Study Compass will alert you here when a test reminder is due.", "study-compass-test");
    if (!shown) toast("The browser would not show the alert. Check that notifications are allowed for this site.", "warn");
    return shown;
  };

  const enable = async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === "granted") {
      setBrowser(true);
      const shown = sendTest("Browser alerts are on");
      if (shown) toast("Browser alerts are on. We sent a test alert so you can see one.", "success");
    } else if (result === "denied") {
      toast("Your browser is blocking notifications for this site. Allow them in the site settings next to the address bar, then press Enable again.", "warn");
    } else if (result === "unsupported") {
      toast("This browser can't show notifications. In-app reminders still appear.", "warn");
    } else {
      toast("Notifications weren't allowed. Press Enable to ask again.");
    }
  };

  const turnOff = () => {
    setBrowser(false);
    toast("Browser alerts turned off. In-app reminders still appear.");
  };

  const status =
    permission === "unsupported"
      ? "This browser can't show notifications. In-app reminders still appear."
      : permission === "denied"
        ? "Blocked by your browser for this site. Open the site settings next to the address bar, set Notifications to Allow, then press Enable."
        : on
          ? "On. Reminders also pop up as browser alerts while Study Compass is open in a tab."
          : permission === "granted"
            ? "Off for this profile. Your browser already allows alerts, so press Enable to turn them on."
            : "Off. Press Enable and your browser will ask for permission.";

  const dot = on ? "is-on" : permission === "denied" && notifications.browser ? "is-blocked" : "";

  return (
    <div className="permission-box">
      <div className="permission-copy">
        <span className={`permission-dot ${dot}`} />
        <div>
          <strong>Browser notifications</strong>
          <p>{status}</p>
          {on ? (
            <p className="permission-tip">
              No alert after a test? Make sure your computer allows notifications from this browser and that Do Not Disturb or Focus is off.
            </p>
          ) : null}
        </div>
      </div>
      <div className="permission-actions">
        {on ? (
          <>
            <Button size="sm" variant="secondary" icon="bell" onClick={() => sendTest("Test alert from Study Compass")}>
              Send test
            </Button>
            <Button size="sm" variant="ghost" onClick={turnOff}>Turn off</Button>
          </>
        ) : (
          <Button size="sm" variant="primary" icon="bell" onClick={enable} disabled={permission === "unsupported"}>
            Enable
          </Button>
        )}
      </div>
    </div>
  );
}
