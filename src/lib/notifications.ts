export type PermissionState = NotificationPermission | "unsupported";

export function notificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function notificationPermission(): PermissionState {
  if (!notificationsSupported()) return "unsupported";
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission === "granted" || Notification.permission === "denied") return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

/**
 * Shows a system notification. Each `tag` gets its own alert: reusing one tag
 * would silently replace the previous alert instead of popping up a new one.
 */
export function showBrowserNotification(title: string, body: string, tag = `study-compass-${Date.now()}`): boolean {
  if (!notificationsSupported() || Notification.permission !== "granted") return false;
  try {
    const alert = new Notification(title, { body, icon: `${import.meta.env.BASE_URL}compass.svg`, tag });
    alert.onclick = () => {
      window.focus();
      alert.close();
    };
    return true;
  } catch {
    return false;
  }
}
