import { useState, type FormEvent, type ReactNode } from "react";
import { useStore } from "../state/store";
import { Icon } from "../components/Icon";
import { Button, Field } from "../components/ui";
import { passwordProblems } from "../lib/password";
import { authMessage, supabase } from "../lib/supabase";
import { playSound } from "../lib/sound";
import { AuthHero } from "./SignIn";
import { PasswordRules } from "./ResetPassword";

function CloudLayout({ title, lead, children }: { title: string; lead: string; children?: ReactNode }) {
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
        </div>
      </div>
    </div>
  );
}

/** Shown while Supabase checks for a saved session or loads the account's data. */
export function CloudLoading() {
  return (
    <div className="cloud-loading" role="status" aria-live="polite">
      <span className="logo-mark logo-mark-lg"><Icon name="compass" size={28} /></span>
      <p>Loading your Study Compass…</p>
    </div>
  );
}

export function CloudErrorPage() {
  const { cloudError, retryCloud, signOut } = useStore();
  return (
    <CloudLayout title="Couldn't open your account" lead={cloudError ?? "Something went wrong while loading your data."}>
      <div className="login-card">
        <Button full icon="refresh" onClick={retryCloud}>Try again</Button>
        <Button full variant="secondary" icon="log-out" onClick={signOut}>Log out</Button>
      </div>
    </CloudLayout>
  );
}

/** After opening a Supabase "reset password" email link: the account is signed in and picks a new password. */
export function CloudNewPasswordPage() {
  const { finishRecovery, toast, activeProfile } = useStore();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const problems = passwordProblems(password);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !supabase) return;
    setError(null);
    if (problems.length) return setError(`Your new password needs ${problems.join(", ")}.`);
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    const { error: failed } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (failed) {
      playSound("error");
      return setError(authMessage(failed));
    }
    playSound("success");
    toast("Password changed. You're logged in.", "success");
    finishRecovery();
  };

  return (
    <CloudLayout title="Choose a new password" lead="You opened a reset link from your email. Pick a new password for your account.">
      <form className="login-card" onSubmit={submit} noValidate>
        {activeProfile ? (
          <p className="login-created" role="status"><Icon name="check" size={14} /> Link confirmed for {activeProfile.email}</p>
        ) : null}
        <Field label="New password" htmlFor="cloud-password">
          <div className="login-password">
            <input id="cloud-password" className="input" type={show ? "text" : "password"} autoComplete="new-password"
              placeholder="At least 8 characters" value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} />
            <button type="button" className="login-reveal" onClick={() => setShow((v) => !v)}
              aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
              <Icon name="eye" size={16} />
            </button>
          </div>
        </Field>
        <PasswordRules password={password} />
        <Field label="Confirm new password" htmlFor="cloud-confirm">
          <input id="cloud-confirm" className="input" type={show ? "text" : "password"} autoComplete="new-password"
            placeholder="Type it again" value={confirm} onChange={(e) => { setConfirm(e.target.value); setError(null); }} />
        </Field>
        {error ? <p className="login-error" role="alert"><Icon name="alert" size={14} /> {error}</p> : null}
        <Button type="submit" full iconAfter="arrow-right" disabled={busy}>{busy ? "Saving…" : "Save new password"}</Button>
      </form>
    </CloudLayout>
  );
}

/** Formats a family code as XXXX-XXXX. */
export function formatFamilyCode(code: string): string {
  return code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
}
