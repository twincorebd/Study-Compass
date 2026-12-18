import { useEffect, useState, type ReactNode } from "react";
import { useStore } from "../state/store";
import { useReminderEngine } from "../state/reminders";
import { GradeQuickSwitch } from "./GradeSwitch";
import { Icon, type IconName } from "./Icon";
import { Avatar, IconButton, ToastHost } from "./ui";
import { SoundButton } from "./SoundControl";
import { Backdrop } from "./Backdrop";
import { navigate, roleHome, useRoute } from "../app/router";
import { gradePreset } from "../lib/grade";
import type { Role } from "../types";

interface NavItem {
  path: string;
  label: string;
  icon: IconName;
}

const STUDENT_NAV: NavItem[] = [
  { path: "/home", label: "Home", icon: "home" },
  { path: "/subjects", label: "Subjects", icon: "book" },
  { path: "/work", label: "My Work", icon: "check-square" },
  { path: "/learning", label: "Learning", icon: "play" },
  { path: "/arena", label: "Arena", icon: "rocket" },
  { path: "/assistant", label: "Ask Compass", icon: "sparkles" },
  { path: "/progress", label: "Progress", icon: "chart" },
  { path: "/grades", label: "Grade Tracker", icon: "trophy" },
  { path: "/reminders", label: "Reminders", icon: "bell" },
];

const PARENT_NAV: NavItem[] = [
  { path: "/parent", label: "Overview", icon: "home" },
  { path: "/parent/progress", label: "Progress", icon: "chart" },
  { path: "/parent/reminders", label: "Reminders", icon: "bell" },
];

function isActive(current: string, path: string): boolean {
  if (current === path) return true;
  if (path === "/home" || path === "/parent") return false;
  return current.startsWith(`${path}/`);
}

const ROLE_LABEL: Record<Role, string> = { student: "Student", parent: "Parent" };

export function Shell({ children }: { children: ReactNode }) {
  const { activeProfile, activeStudent, signOut, setGrade, claimDailyCheckIn } = useStore();
  const route = useRoute();
  const [drawerOpen, setDrawerOpen] = useState(false);
  useReminderEngine();

  const role = activeProfile?.role ?? "student";
  const grade = (activeStudent?.grade ?? 7) as 5 | 7 | 10;

  useEffect(() => {
    setDrawerOpen(false);
  }, [route.path]);

  useEffect(() => {
    if (role === "student") claimDailyCheckIn();
  }, [role, activeProfile?.id, claimDailyCheckIn]);

  useEffect(() => {
    if (role === "student") {
      document.documentElement.dataset.grade = String(grade);
    } else {
      delete document.documentElement.dataset.grade;
    }
    return () => {
      delete document.documentElement.dataset.grade;
    };
  }, [role, grade]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  if (!activeProfile) return null;

  const preset = gradePreset(grade);
  const nav = role === "parent" ? PARENT_NAV : STUDENT_NAV;
  const settingsPath = role === "parent" ? "/parent/settings" : "/settings";
  const home = roleHome(role);
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  const studentNav = role === "student" && !preset.showGradeTracker
    ? nav.filter((item) => item.path !== "/grades")
    : nav;

  const handleSignOut = () => {
    signOut();
    navigate("/signin");
  };

  return (
    <div className={`app-shell ${drawerOpen ? "drawer-open" : ""}`} data-grade={role === "student" ? grade : undefined}>
      <Backdrop />
      <a className="skip-link" href="#main-content">Skip to content</a>

      <header className="mobile-bar">
        <IconButton icon="menu" label="Open navigation" onClick={() => setDrawerOpen(true)} />
        <button type="button" className="brand brand-sm" onClick={() => navigate(home)}>
          <span className="logo-mark logo-mark-sm"><Icon name="compass" size={19} /></span>
          <span className="brand-wordmark"><strong>Study</strong><strong>Compass</strong></span>
        </button>
        <SoundButton settingsPath={settingsPath} />
        <button type="button" className="mobile-avatar" onClick={() => navigate(settingsPath)} aria-label="Open settings">
          <Avatar initials={activeProfile.initials} size="sm" name={activeProfile.name} />
        </button>
      </header>

      {drawerOpen ? (
        <button type="button" className="drawer-backdrop" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} />
      ) : null}

      <aside className={`sidebar ${drawerOpen ? "is-open" : ""}`} aria-label="Main navigation">
        <div className="sidebar-top">
          <button type="button" className="brand" onClick={() => navigate(home)}>
            <span className="logo-mark"><Icon name="compass" size={24} /></span>
            <span className="brand-wordmark"><strong>Study</strong><strong>Compass</strong></span>
          </button>
          <IconButton
            icon="x"
            label="Close navigation"
            className="sidebar-close"
            onClick={() => setDrawerOpen(false)}
          />
        </div>

        <span className={`role-chip role-chip-${role}`}>
          <Icon name={role === "student" ? "graduation" : "home"} size={14} />
          {ROLE_LABEL[role]}
        </span>

        <nav className="nav">
          {studentNav.map((item) => (
            <a
              key={item.path}
              href={`#${item.path}`}
              className={`nav-item ${isActive(route.path, item.path) ? "is-active" : ""}`}
              aria-current={isActive(route.path, item.path) ? "page" : undefined}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {role === "student" && item.path === "/reminders" ? <span className="nav-dot" aria-hidden="true" /> : null}
              {role === "student" && preset.showExamCountdown && item.path === "/grades" ? (
                <span className="nav-tag">Exams</span>
              ) : null}
            </a>
          ))}
          <div className="nav-divider" />
          <a
            href={`#${settingsPath}`}
            className={`nav-item ${isActive(route.path, settingsPath) ? "is-active" : ""}`}
            aria-current={isActive(route.path, settingsPath) ? "page" : undefined}
          >
            <Icon name="settings" size={19} />
            <span>Settings</span>
          </a>
        </nav>

        {role === "student" ? (
          <div className="sidebar-grade">
            <GradeQuickSwitch grade={grade} onChange={setGrade} />
          </div>
        ) : (
          <div className="sidebar-grade">
            <div className="sidebar-context">
              <Icon name="graduation" size={16} />
              <span>Linked learner · {activeStudent?.firstName ?? "your child"}, Grade {grade}</span>
            </div>
          </div>
        )}

        <div className="sidebar-profile">
          <Avatar initials={activeProfile.initials} name={activeProfile.name} />
          <div className="sidebar-profile-copy">
            <strong>{activeProfile.name}</strong>
            <span>{ROLE_LABEL[role]} · {role === "student" ? `Grade ${grade}` : "linked learner"}</span>
          </div>
          <IconButton icon="log-out" label="Sign out" onClick={handleSignOut} />
        </div>
      </aside>

      <div className="main-column">
        <div className="top-strip">
          <span className="top-date"><Icon name="calendar" size={14} /> {today}</span>
          <div className="top-actions">
            <SoundButton settingsPath={settingsPath} />
            <span className="demo-pill"><Icon name="lock" size={12} /> Demo data</span>
            <span className={`role-chip role-chip-${role}`}>{ROLE_LABEL[role]}</span>
          </div>
        </div>
        <main className="content" id="main-content" tabIndex={-1}>
          <div className="content-inner">{children}</div>
        </main>
      </div>

      <ToastHost />
    </div>
  );
}
