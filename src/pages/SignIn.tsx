import { useEffect, useState, type FormEvent } from "react";
import { landingPath, navigate } from "../app/router";
import type { Role } from "../types";
import { useStore } from "../state/store";
import { Icon } from "../components/Icon";
import { Button, Field } from "../components/ui";
import { HowItWorksList } from "../components/HowItWorks";
import { HumanCheck } from "../components/HumanCheck";
import { checkPassword } from "../lib/password";
import { playSound } from "../lib/sound";
import { authMessage, cloudEnabled, supabase } from "../lib/supabase";

/** Set by the sign-up page so the login form can fill in the new email. */
export const NEW_ACCOUNT_KEY = "study-compass:new-account";
/** Set by the reset page so the login form can fill in the email after a reset. */
export const PASSWORD_RESET_KEY = "study-compass:password-reset";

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

/** Demo-only password shared by the fictional accounts. There is no server, so this is a front door, not security. */
const DEMO_PASSWORD = "study123";

const PROFILE_EMAIL_HINT = "ava.reyes@glentech.school";

const FEATURES = [
  { icon: "sparkles" as const, title: "Decide what to study next", body: "A planner that uses deadlines, effort and your weak topics." },
  { icon: "brain" as const, title: "Practise the tricky bits", body: "Notes, flashcards and quizzes that adapt to your mistakes." },
  { icon: "chart" as const, title: "See it all add up", body: "Progress, grades and a class leaderboard you can actually influence." },
];

export function SignInPage() {
  const { state, signIn } = useStore();
  const [selected, setSelected] = useState<Role | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Step 1 is the login form; once it passes, step 2 asks which role to open. */
  const [account, setAccount] = useState<string | null>(null);
  /** "I'm not a robot" check; it must be passed again after every failed login. */
  const [human, setHuman] = useState(false);
  /** Hidden honeypot field: people never see it, simple bots fill in every input. */
  const [honeypot, setHoneypot] = useState("");
  const [created, setCreated] = useState<null | "account" | "reset">(null);
  const [busy, setBusy] = useState(false);

  // Coming back from the sign-up page: fill in the new email once.
  useEffect(() => {
    for (const [key, kind] of [[NEW_ACCOUNT_KEY, "account"], [PASSWORD_RESET_KEY, "reset"]] as const) {
      const fresh = sessionStorage.getItem(key);
      if (!fresh) continue;
      sessionStorage.removeItem(key);
      setEmail(fresh);
      setCreated(kind);
    }
  }, []);

  const loggedIn = account ? Object.values(state.profiles).find((p) => p.email === account) ?? null : null;
  const isDemo = loggedIn ? Object.values(PROFILES).some((demo) => demo.id === loggedIn.id) : false;
  const linkedChild = loggedIn?.linkedStudentId ? state.profiles[loggedIn.linkedStudentId] : undefined;
  /** Demo logins may open either demo space; a new account opens its own. */
  const cards = isDemo
    ? (Object.keys(ROLE_COPY) as Role[]).map((role) => ({ key: role, role, id: PROFILES[role].id, name: PROFILES[role].name, detail: PROFILES[role].detail }))
    : loggedIn
      ? [{
          key: loggedIn.id,
          role: loggedIn.role,
          id: loggedIn.id,
          name: loggedIn.name,
          detail: loggedIn.role === "student" ? `Grade ${loggedIn.grade ?? 7}` : `Parent of ${linkedChild?.name ?? "your child"}`,
        }]
      : [];

  const enter = (profileId: string) => {
    const profile = state.profiles[profileId];
    if (!profile) return;
    signIn(profileId);
    navigate(landingPath(profile.role, profile.settings.landing));
  };

  const logIn = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const typed = email.trim().toLowerCase();
    if (!typed || !password) {
      setError("Enter your email and password.");
      return;
    }
    if (!human) {
      setError("Tick \u201cI'm not a robot\u201d and finish the picture check first.");
      return;
    }
    const profile = Object.values(state.profiles).find((p) => p.email.toLowerCase() === typed);
    // Not an account saved in this browser: try the cloud account (Supabase), if this copy has one.
    if (!profile && supabase) {
      setBusy(true);
      const { error: failed } = honeypot
        ? { error: { code: "invalid_credentials" } }
        : await supabase.auth.signInWithPassword({ email: typed, password });
      if (failed) {
        setBusy(false);
        setHuman(false);
        playSound("error");
        const message = authMessage(failed);
        setError(message.startsWith("That email and password")
          ? "That email and password don't match an account. Do the robot check again to retry."
          : message);
        return;
      }
      // Signed in: the app loads the account and opens it. Stay "busy" until then.
      setPassword("");
      return;
    }
    const credential = profile ? state.credentials[profile.id] : undefined;
    setBusy(true);
    let ok = false;
    try {
      ok = Boolean(profile) && !honeypot && (credential ? await checkPassword(password, credential) : password === DEMO_PASSWORD);
    } catch {
      ok = false;
    } finally {
      setBusy(false);
    }
    if (!ok || !profile) {
      setHuman(false);
      playSound("error");
      setError("That email and password don't match an account. Do the robot check again to retry.");
      return;
    }
    setCreated(null);
    setError(null);
    setPassword("");
    setShowPassword(false);
    setSelected(profile.role);
    setAccount(profile.email);
  };

  const logOut = () => {
    setAccount(null);
    setHuman(false);
    setSelected(null);
    setError(null);
  };

  const fillDemo = () => {
    const profile = state.profiles[PROFILES.student.id];
    if (!profile) return;
    setEmail(profile.email);
    setPassword(DEMO_PASSWORD);
    setError(null);
  };

  return (
    <div className="signin">
      <AuthHero />

      <div className="signin-panel">
        <div className="signin-panel-inner">
          <header className="signin-head">
            <span className="signin-mobile-brand">
              <span className="logo-mark"><Icon name="compass" size={20} /></span>
              <strong>Study Compass</strong>
            </span>
            <h2>{account ? "Choose your space" : "Log in to your space"}</h2>
            <p>
              {account
                ? "Open the student space or the parent view. You can switch at any time from Settings."
                : "Log in first, then choose whether to continue as a student or a parent."}
            </p>
          </header>

          {!account ? (
          <form className="login-card" onSubmit={logIn} noValidate>
            {created ? (
              <p className="login-created" role="status">
                <Icon name="check" size={14} />{" "}
                {created === "reset" ? "Password reset. Log in with your new password." : "Account created. Log in with your new password."}
              </p>
            ) : null}
            <div className="login-quick" role="group" aria-label="Try the demo">
              {(Object.keys(PROFILES) as Role[]).map((role) => (
                <Button
                  key={role}
                  variant={role === "student" ? "primary" : "secondary"}
                  icon={role === "student" ? "graduation" : "home"}
                  disabled={!state.profiles[PROFILES[role].id]}
                  onClick={() => enter(PROFILES[role].id)}
                >
                  Try the demo {role}
                </Button>
              ))}
            </div>
            <p className="login-quick-note">
              Opens {PROFILES.student.name} or {PROFILES.parent.name} straight away. Accounts you create log in below.
            </p>
            <p className="login-or"><span>or log in</span></p>
            <Field label="Email" htmlFor="login-email">
              <input
                id="login-email"
                className="input"
                type="email"
                autoComplete="username"
                placeholder="you@school.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(null); }}
              />
            </Field>
            <div className="field">
              <div className="login-label-row">
                <label htmlFor="login-password" className="field-label">Password</label>
                <button type="button" className="login-forgot" onClick={() => navigate("/reset")}>Forgot password?</button>
              </div>
              <div className="login-password">
                <input
                  id="login-password"
                  className="input"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(null); }}
                />
                <button
                  type="button"
                  className="login-reveal"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  <Icon name="eye" size={16} />
                </button>
              </div>
            </div>
            <input
              className="login-hp"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
            <HumanCheck verified={human} onChange={setHuman} />
            {error ? (
              <p className="login-error" role="alert">
                <Icon name="alert" size={14} /> {error}
              </p>
            ) : null}
            <Button type="submit" full iconAfter="arrow-right" disabled={busy}>{busy ? "Checking…" : "Log in"}</Button>
            <p className="login-demo">
              Demo login: <code>{PROFILE_EMAIL_HINT}</code> / <code>{DEMO_PASSWORD}</code>{" "}
              <button type="button" onClick={fillDemo}>Fill it in</button>
            </p>
            <p className="login-signup">
              New to Study Compass?{" "}
              <button type="button" onClick={() => navigate("/signup")}>Create an account</button>
            </p>
          </form>
          ) : (
          <>
          <div className="login-welcome">
            <span className="login-welcome-icon"><Icon name="check" size={16} /></span>
            <span>
              Logged in as <strong>{account}</strong>
            </span>
            <button type="button" className="login-switch" onClick={logOut}>Log out</button>
          </div>

          <div className="role-list">
            {cards.map((card) => {
              const role = card.role;
              const copy = ROLE_COPY[role];
              const demo = card;
              const isSelected = selected === role;
              return (
                <div
                  key={card.key}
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
                    onClick={() => enter(card.id)}
                    aria-label={`Continue as ${copy.label} ${demo.name}`}
                  >
                    Enter
                  </Button>
                </div>
              );
            })}
          </div>
          </>
          )}

          <HowItWorksList />

          <footer className="signin-foot">
            <p>
              <Icon name="lock" size={14} /> {cloudEnabled
                ? "Accounts you create are saved securely in the cloud. The fictional demo profiles stay on this device."
                : "All profiles are fictional. Session and settings are saved to this device."}
            </p>
            <p className="signin-credit">Built for the GlenTech Summit I AI Hackathon challenge “Your Smart Study Space”.</p>
          </footer>
        </div>
      </div>
    </div>
  );
}

/** Purple brand panel shared by the login and sign-up pages. */
export function AuthHero() {
  return (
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
<span>{cloudEnabled ? "Demo data stays in this browser. Your own account syncs across devices." : "Demo data. Everything stays in this browser."}</span>
    </div>
  </div>
  );
}
