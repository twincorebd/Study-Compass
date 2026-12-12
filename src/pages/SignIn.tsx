import { useState } from "react";
import { landingPath, navigate } from "../app/router";
import type { Role } from "../types";
import { useStore } from "../state/store";
import { Icon } from "../components/Icon";
import { Button } from "../components/ui";
import { HowItWorksList } from "../components/HowItWorks";

const ROLE_COPY: Record<Role, { label: string; tagline: string; accent: string }> = {
  student: {
    label: "Student",
    tagline: "Plan what to study next, practise what is tricky, and watch your progress grow.",
    accent: "student",
  },
  parent: {
    label: "Parent",
    tagline: "See upcoming tests, homework completion and weekly study activity at a glance.",
    accent: "parent",
  },
};

const PROFILES: Record<Role, { name: string; detail: string; initials: string; id: string }> = {
  student: { name: "Ava Reyes", detail: "Grade 7 · GlenTech Academy", initials: "AR", id: "stu-ava" },
  parent: { name: "Mia Reyes", detail: "Parent of Ava · Grade 7B", initials: "MR", id: "par-mia" },
};

const FEATURES = [
  { icon: "sparkles" as const, title: "Decide what to study next", body: "A planner that uses deadlines, effort and your weak topics." },
  { icon: "brain" as const, title: "Practise the tricky bits", body: "Notes, flashcards and quizzes that adapt to your mistakes." },
  { icon: "chart" as const, title: "See it all add up", body: "Progress, grades and a class leaderboard you can actually influence." },
];

export function SignInPage() {
  const { state, signIn } = useStore();
  const [selected, setSelected] = useState<Role | null>(null);

  const go = (role: Role) => {
    const profileId = PROFILES[role].id;
    const profile = state.profiles[profileId];
    if (!profile) return;
    signIn(profileId);
    navigate(landingPath(role, profile.settings.landing));
  };

  return (
    <div className="signin">
      <div className="signin-hero">
        <div className="signin-brand">
          <span className="logo-mark logo-mark-lg">
            <Icon name="compass" size={28} />
          </span>
          <div>
            <strong>Study</strong>
            <strong>Compass</strong>
          </div>
        </div>

        <div className="signin-hero-copy">
          <span className="signin-eyebrow">GlenTech Summit · AI Hackathon</span>
          <h1>Your Smart<br />Study Space</h1>
          <p>
            Homework, tests and revision across every subject — Study Compass turns the pile into a clear next step.
          </p>
          <ul className="signin-features">
            {FEATURES.map((feature) => (
              <li key={feature.title}>
                <span className="signin-feature-icon"><Icon name={feature.icon} size={18} /></span>
                <span>
                  <strong>{feature.title}</strong>
                  <em>{feature.body}</em>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="signin-hero-foot">
          <span className="badge badge-glass">Demo data only</span>
          <span>No account needed. Everything stays in this browser.</span>
        </div>
      </div>

      <div className="signin-panel">
        <div className="signin-panel-inner">
          <header className="signin-head">
            <span className="signin-mobile-brand">
              <span className="logo-mark"><Icon name="compass" size={20} /></span>
              <strong>Study Compass</strong>
            </span>
            <h2>Sign in to your space</h2>
            <p>Pick a demo profile to explore. You can switch roles at any time from Settings.</p>
          </header>

          <div className="role-list">
            {(Object.keys(ROLE_COPY) as Role[]).map((role) => {
              const copy = ROLE_COPY[role];
              const demo = PROFILES[role];
              const isSelected = selected === role;
              return (
                <div
                  key={role}
                  className={`role-card role-${role} ${isSelected ? "is-selected" : ""}`}
                  onMouseEnter={() => setSelected(role)}
                >
                  <span className="role-icon">
                    <Icon name={role === "student" ? "graduation" : "home"} size={22} />
                  </span>
                  <div className="role-copy">
                    <div className="role-title">
                      <h3>{copy.label}</h3>
                      <span className="role-demo-name">{demo.name}</span>
                    </div>
                    <p>{copy.tagline}</p>
                    <span className="role-detail">{demo.detail}</span>
                  </div>
                  <Button
                    variant={role === "student" ? "primary" : "secondary"}
                    iconAfter="arrow-right"
                    onClick={() => go(role)}
                    aria-label={`Continue as ${copy.label} ${demo.name}`}
                  >
                    Enter
                  </Button>
                </div>
              );
            })}
          </div>

          <HowItWorksList />

          <footer className="signin-foot">
            <p>
              <Icon name="lock" size={14} /> All profiles are fictional. Session and settings are saved to this device.
            </p>
            <p className="signin-credit">Built for the GlenTech Summit I AI Hackathon challenge “Your Smart Study Space”.</p>
          </footer>
        </div>
      </div>
    </div>
  );
}
