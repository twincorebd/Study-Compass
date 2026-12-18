import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { navigate, useRoute } from "../app/router";
import { useStore } from "../state/store";
import { Icon } from "../components/Icon";
import { Button, Field, Segmented } from "../components/ui";
import { HumanCheck } from "../components/HumanCheck";
import { RecoveryCodeCard } from "../components/RecoveryCode";
import {
  EMAIL_PATTERN,
  checkRecoveryCode,
  clearResetFailures,
  hashPassword,
  hashRecoveryCode,
  makeRecoveryCode,
  normalizeRecoveryCode,
  passwordProblems,
  recordResetFailure,
  resetLockMinutes,
} from "../lib/password";
import { MAIL_INBOX_URL, consumeResetToken, emailResetAvailable, findResetToken, sendResetEmail } from "../lib/resetEmail";
import { playSound } from "../lib/sound";
import { AuthHero, PASSWORD_RESET_KEY } from "./SignIn";
import { appUrl, authMessage, cloudEnabled, supabase } from "../lib/supabase";

type Method = "email" | "code";

const DEMO_NOTICE = "This is a demo account. It always uses the shared demo password shown on the log-in page.";
const ROBOT_ERROR = "Tick “I'm not a robot” and finish the picture check first.";
const CRYPTO_ERROR = "Your browser couldn't secure the password. Open the app at http://localhost:5173 and try again.";

/**
 * "Forgot password?" (`#/reset`): email me a link, or use the recovery code.
 * The emailed link comes back as `#/reset?token=…` and opens the set-password form.
 */
export function ResetPasswordPage() {
  const route = useRoute();
  const token = route.query.get("token");
  const [method, setMethod] = useState<Method>("email");
  const [recoveryDone, setRecoveryDone] = useState(false);
  /** null while checking whether this copy has a server that can send email. */
  const [canEmail, setCanEmail] = useState<boolean | null>(null);

  useEffect(() => {
    let live = true;
    (cloudEnabled ? Promise.resolve(true) : emailResetAvailable()).then((ok) => {
      if (!live) return;
      setCanEmail(ok);
      if (!ok) setMethod("code");
    });
    return () => { live = false; };
  }, []);

  if (token) {
    return (
      <ResetLayout title="Choose a new password" lead="You opened a reset link from your email. Pick a new password for your account.">
        <LinkReset token={token} />
      </ResetLayout>
    );
  }

  return (
    <ResetLayout
      title={recoveryDone ? "Password changed" : "Reset your password"}
      lead={
        recoveryDone
          ? "Your new password is ready. Your old recovery code no longer works, so save this new one."
          : method === "email" && canEmail !== false
            ? "We'll email you a link to choose a new password. Or use the recovery code you saved when you made your account."
            : "Enter the recovery code you saved when you made your account, then choose a new password."
      }
    >
      {canEmail === false && !recoveryDone ? (
        <p className="reset-sent reset-offline">
          <Icon name="lock" size={14} /> This online copy has no email server, so reset with the recovery code you got when you made your account.
        </p>
      ) : null}
      {canEmail && !recoveryDone ? (
        <Segmented<Method>
          className="reset-methods"
          label="How to reset"
          value={method}
          onChange={setMethod}
          options={[
            { value: "email", label: "Email me a link", icon: "mail" },
            { value: "code", label: "Use recovery code", icon: "lock" },
          ]}
        />
      ) : null}
      {canEmail === null ? (
        <div className="login-card"><p className="reset-sent">Loading…</p></div>
      ) : method === "email" ? <EmailReset /> : <CodeReset onDone={() => setRecoveryDone(true)} />}
    </ResetLayout>
  );
}

function ResetLayout({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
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
            <h2>{title}</h2>
            <p>{lead}</p>
          </header>
          {children}
          <footer className="signin-foot">
            <p>
              <Icon name="lock" size={14} /> {cloudEnabled
                ? "Reset links work once, in the browser where you asked for them. Recovery codes are for accounts saved only in this browser."
                : "Reset links last 30 minutes and work once, in this browser. Lost your email and code? A linked parent can set a new password from Settings."}
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ Email me a link ----------------------------- */

function EmailReset() {
  const { state } = useStore();
  const [email, setEmail] = useState("");
  const [human, setHuman] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  /** The link went through Supabase (a cloud account) rather than the local mail catcher. */
  const [viaCloud, setViaCloud] = useState(false);
  const [busy, setBusy] = useState(false);
  const clear = () => { setError(null); setNotice(null); };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    clear();
    const typed = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(typed)) return setError("Enter the email you log in with.");
    const profile = Object.values(state.profiles).find((p) => p.email.toLowerCase() === typed);
    if (profile && !state.credentials[profile.id]) return setNotice(DEMO_NOTICE);
    if (!human) return setError(ROBOT_ERROR);
    if (honeypot) { setHuman(false); return setError("Something went wrong. Please try again."); }

    setBusy(true);
    try {
      // Unknown emails get the same "check your inbox" answer, so this can't be used to find accounts.
      if (!profile && supabase) {
        const { error: failed } = await supabase.auth.resetPasswordForEmail(typed, { redirectTo: appUrl() });
        // Only problems with sending are shown; "no such account" looks the same as success.
        if (failed && (failed.status === 429 || /rate limit|fetch|network/i.test(failed.message))) {
          setHuman(false);
          playSound("error");
          return setError(authMessage(failed));
        }
        setViaCloud(true);
      } else if (profile) {
        setViaCloud(false);
        const result = await sendResetEmail(profile.id, typed);
        if (!result.ok) {
          setHuman(false);
          playSound("error");
          return setError(
            result.reason === "wait"
              ? "We just sent you a link. Check your inbox, or wait 30 seconds to send another."
              : result.reason === "smtp" || result.reason === "network"
                ? "The email couldn't be sent: the local mail catcher isn't running (start it with npm run mail). You can use your recovery code instead."
                : "The email couldn't be sent right now. Try again in a minute, or use your recovery code.",
          );
        }
      }
      playSound("send");
      setSentTo(typed);
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <div className="login-card">
        <p className="login-created" role="status">
          <Icon name="mail" size={14} /> Check your inbox
        </p>
        <p className="reset-sent">
          If an account uses <strong>{sentTo}</strong>, a reset link is on its way.{" "}
          {viaCloud
            ? "Open it in this browser. It works once; check your spam folder if it doesn't arrive."
            : "It works for 30 minutes, once, in this browser."}
        </p>
        {viaCloud ? null : <p className="reset-sent">
          Testing on this computer? Emails land in the local inbox:{" "}
          <a href={MAIL_INBOX_URL} target="_blank" rel="noreferrer">{MAIL_INBOX_URL.replace("http://", "")}</a>
        </p>}
        <Button variant="secondary" full icon="refresh" onClick={() => { setSentTo(null); setHuman(false); }}>
          Send another link
        </Button>
        <p className="login-signup">
          <button type="button" onClick={() => navigate("/signin")}>Back to log in</button>
        </p>
      </div>
    );
  }

  return (
    <form className="login-card" onSubmit={submit} noValidate>
      <Field label="Email" htmlFor="reset-email">
        <input id="reset-email" className="input" type="email" autoComplete="username" placeholder="you@school.com"
          value={email} onChange={(e) => { setEmail(e.target.value); clear(); }} />
      </Field>
      <input className="login-hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
        value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      <HumanCheck verified={human} onChange={setHuman} />
      {notice ? <p className="login-created" role="status"><Icon name="lightbulb" size={14} /> {notice}</p> : null}
      {error ? <p className="login-error" role="alert"><Icon name="alert" size={14} /> {error}</p> : null}
      <Button type="submit" full icon="mail" disabled={busy}>{busy ? "Sending…" : "Email me a reset link"}</Button>
      <p className="login-signup">
        Remembered it? <button type="button" onClick={() => navigate("/signin")}>Back to log in</button>
      </p>
    </form>
  );
}

/* ----------------------- The link from the email (?token) ------------------- */

function LinkReset({ token }: { token: string }) {
  const { state, setCredentials, signOut, activeProfile } = useStore();
  const [record, setRecord] = useState<Awaited<ReturnType<typeof findResetToken>> | undefined>(undefined);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    findResetToken(token).then((found) => { if (live) setRecord(found); });
    return () => { live = false; };
  }, [token]);

  const profile = record ? state.profiles[record.profileId] : undefined;
  const problems = passwordProblems(password);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !profile || !record) return;
    setError(null);
    if (problems.length) return setError(`Your new password needs ${problems.join(", ")}.`);
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    try {
      // Check again: the link may have been used in another tab meanwhile.
      if (!(await findResetToken(token))) { setRecord(null); return; }
      setCredentials(profile.id, { credential: await hashPassword(password) });
      await consumeResetToken(token);
      playSound("success");
      if (activeProfile) signOut();
      sessionStorage.setItem(PASSWORD_RESET_KEY, profile.email);
      navigate("/signin");
    } catch {
      setError(CRYPTO_ERROR);
    } finally {
      setBusy(false);
    }
  };

  if (record === undefined) return <div className="login-card"><p className="reset-sent">Checking your link…</p></div>;

  if (!record || !profile) {
    return (
      <div className="login-card">
        <p className="login-error" role="alert">
          <Icon name="alert" size={14} /> This reset link has expired, was already used, or was opened in a different browser.
        </p>
        <p className="reset-sent">Links last 30 minutes and work once. Ask for a new one in the browser where you use Study Compass.</p>
        <Button full icon="mail" onClick={() => navigate("/reset")}>Get a new link</Button>
        <p className="login-signup"><button type="button" onClick={() => navigate("/signin")}>Back to log in</button></p>
      </div>
    );
  }

  return (
    <form className="login-card" onSubmit={submit} noValidate>
      <p className="login-created" role="status"><Icon name="check" size={14} /> Link confirmed for {profile.email}</p>
      <Field label="New password" htmlFor="link-password">
        <div className="login-password">
          <input id="link-password" className="input" type={show ? "text" : "password"} autoComplete="new-password"
            placeholder="At least 8 characters" value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} />
          <button type="button" className="login-reveal" onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
            <Icon name="eye" size={16} />
          </button>
        </div>
      </Field>
      <PasswordRules password={password} />
      <Field label="Confirm new password" htmlFor="link-confirm">
        <input id="link-confirm" className="input" type={show ? "text" : "password"} autoComplete="new-password"
          placeholder="Type it again" value={confirm} onChange={(e) => { setConfirm(e.target.value); setError(null); }} />
      </Field>
      {error ? <p className="login-error" role="alert"><Icon name="alert" size={14} /> {error}</p> : null}
      <Button type="submit" full iconAfter="arrow-right" disabled={busy}>{busy ? "Saving…" : "Save new password"}</Button>
    </form>
  );
}

/* ------------------------------ Recovery code ------------------------------- */

function CodeReset({ onDone }: { onDone: () => void }) {
  const { state, setCredentials } = useStore();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [human, setHuman] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Set once the reset worked: the new one-time code to show. */
  const [newCode, setNewCode] = useState<string | null>(null);

  const problems = passwordProblems(password);
  const clear = () => { setError(null); setNotice(null); };
  const typedEmail = email.trim().toLowerCase();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    clear();
    if (!EMAIL_PATTERN.test(typedEmail)) return setError("Enter the email you log in with.");

    const profile = Object.values(state.profiles).find((p) => p.email.toLowerCase() === typedEmail);
    // The fictional demo accounts have no password of their own to reset.
    if (profile && !state.credentials[profile.id]) return setNotice(DEMO_NOTICE);
    if (!profile && cloudEnabled) return setNotice("Recovery codes are only for accounts saved in this browser. For your online account, use “Email me a link”.");

    const locked = resetLockMinutes(typedEmail);
    if (locked) return setError(`Too many wrong codes. Try again in ${locked} minute${locked === 1 ? "" : "s"}.`);
    if (normalizeRecoveryCode(code).length !== 12) return setError("Enter your 12-character recovery code, e.g. K7QF-2M9X-PL4D.");
    if (problems.length) return setError(`Your new password needs ${problems.join(", ")}.`);
    if (password !== confirm) return setError("The two passwords don't match.");
    if (!human) return setError(ROBOT_ERROR);

    setBusy(true);
    try {
      const recovery = profile ? state.recovery[profile.id] : undefined;
      if (profile && !recovery) {
        setHuman(false);
        return setError("This account has no recovery code yet. Use “Email me a link” instead.");
      }
      const ok = Boolean(profile && recovery) && !honeypot && (await checkRecoveryCode(code, recovery!));
      if (!ok || !profile) {
        setHuman(false);
        playSound("error");
        const left = recordResetFailure(typedEmail);
        return setError(
          left
            ? `That email and recovery code don't match. ${left} ${left === 1 ? "try" : "tries"} left, then a 5-minute wait.`
            : "Too many wrong codes. Try again in 5 minutes.",
        );
      }
      // The old code is used up: the account gets a new one along with the new password.
      const fresh = makeRecoveryCode();
      setCredentials(profile.id, { credential: await hashPassword(password), recovery: await hashRecoveryCode(fresh) });
      clearResetFailures(typedEmail);
      playSound("success");
      setPassword("");
      setConfirm("");
      setCode("");
      setNewCode(fresh);
      onDone();
    } catch {
      setError(CRYPTO_ERROR);
    } finally {
      setBusy(false);
    }
  };

  if (newCode) {
    return (
      <div className="login-card">
        <p className="login-created" role="status">
          <Icon name="check" size={14} /> Password reset for {typedEmail}.
        </p>
        <RecoveryCodeCard
          code={newCode}
          email={typedEmail}
          continueLabel="Go to log in"
          onContinue={() => {
            sessionStorage.setItem(PASSWORD_RESET_KEY, typedEmail);
            navigate("/signin");
          }}
        />
      </div>
    );
  }

  return (
    <form className="login-card" onSubmit={submit} noValidate>
      <Field label="Email" htmlFor="reset-email">
        <input id="reset-email" className="input" type="email" autoComplete="username" placeholder="you@school.com"
          value={email} onChange={(e) => { setEmail(e.target.value); clear(); }} />
      </Field>
      <Field label="Recovery code" htmlFor="reset-code" hint="12 letters and numbers. Dashes and spaces don't matter.">
        <input id="reset-code" className="input recovery-input" autoComplete="one-time-code" spellCheck={false}
          placeholder="XXXX-XXXX-XXXX" maxLength={20}
          value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); clear(); }} />
      </Field>
      <Field label="New password" htmlFor="reset-password">
        <div className="login-password">
          <input id="reset-password" className="input" type={showPassword ? "text" : "password"} autoComplete="new-password"
            placeholder="At least 8 characters" value={password} onChange={(e) => { setPassword(e.target.value); clear(); }} />
          <button type="button" className="login-reveal" onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
            <Icon name="eye" size={16} />
          </button>
        </div>
      </Field>
      <PasswordRules password={password} />
      <Field label="Confirm new password" htmlFor="reset-confirm">
        <input id="reset-confirm" className="input" type={showPassword ? "text" : "password"} autoComplete="new-password"
          placeholder="Type it again" value={confirm} onChange={(e) => { setConfirm(e.target.value); clear(); }} />
      </Field>

      <input className="login-hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
        value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      <HumanCheck verified={human} onChange={setHuman} />

      {notice ? <p className="login-created" role="status"><Icon name="lightbulb" size={14} /> {notice}</p> : null}
      {error ? <p className="login-error" role="alert"><Icon name="alert" size={14} /> {error}</p> : null}
      <Button type="submit" full iconAfter="arrow-right" disabled={busy}>
        {busy ? "Checking…" : "Reset password"}
      </Button>
      <p className="login-signup">
        Remembered it? <button type="button" onClick={() => navigate("/signin")}>Back to log in</button>
      </p>
    </form>
  );
}

/** The live checklist under a new-password field. */
export function PasswordRules({ password }: { password: string }) {
  return (
    <ul className="signup-rules" aria-label="Password rules">
      {([
        ["8+ characters", password.length >= 8],
        ["a letter", /[a-z]/i.test(password)],
        ["a number", /\d/.test(password)],
      ] as const).map(([label, ok]) => (
        <li key={label} className={ok ? "is-ok" : ""}>
          <Icon name={ok ? "check" : "x"} size={12} /> {label}
        </li>
      ))}
    </ul>
  );
}
