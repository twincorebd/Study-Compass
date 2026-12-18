import { useState, type FormEvent } from "react";
import { useStore } from "../state/store";
import { Icon } from "./Icon";
import { Badge, Button, Callout, Field, Modal } from "./ui";
import { RecoveryCodeCard } from "./RecoveryCode";
import { PasswordRules } from "../pages/ResetPassword";
import { checkPassword, hashPassword, hashRecoveryCode, makeRecoveryCode, passwordProblems } from "../lib/password";
import { playSound } from "../lib/sound";
import { authMessage, supabase } from "../lib/supabase";
import { formatFamilyCode } from "../pages/CloudAccount";

type Mode = null | "change" | "code" | "child";

/**
 * Settings card: change your password, make a new recovery code, and (for a
 * parent) set a new password for a linked child who forgot theirs.
 */
export function PasswordSettings() {
  const { cloud } = useStore();
  return cloud ? <CloudPasswordSettings /> : <LocalPasswordSettings />;
}

/** Cloud (Supabase) accounts: change password, the family code, and how resets work. */
function CloudPasswordSettings() {
  const { activeProfile, activeStudent, cloud, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!activeProfile || !cloud) return null;
  const child = activeProfile.role === "parent" ? activeStudent : null;

  const start = () => {
    setOpen(true);
    setCurrent("");
    setNext("");
    setConfirm("");
    setShow(false);
    setError(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !supabase) return;
    setError(null);
    if (!current) return setError("Enter your current password.");
    const problems = passwordProblems(next);
    if (problems.length) return setError(`The new password needs ${problems.join(", ")}.`);
    if (next !== confirm) return setError("The two new passwords don't match.");
    setBusy(true);
    try {
      // Supabase doesn't ask for the old password, so check it here first.
      const check = await supabase.auth.signInWithPassword({ email: activeProfile.email, password: current });
      if (check.error) {
        playSound("error");
        return setError(check.error.code === "invalid_credentials" ? "Your current password isn't right." : authMessage(check.error));
      }
      const { error: failed } = await supabase.auth.updateUser({ password: next });
      if (failed) {
        playSound("error");
        return setError(authMessage(failed));
      }
      playSound("success");
      toast("Password changed", "success");
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async () => {
    if (!cloud.familyCode) return;
    try {
      await navigator.clipboard.writeText(formatFamilyCode(cloud.familyCode));
      toast("Family code copied", "success");
    } catch {
      toast("Couldn't copy. Select the code and copy it instead.", "warn");
    }
  };

  return (
    <>
      <div className="reset-actions">
        <div>
          <strong>Password</strong>
          <p>Change the password you use to log in. You'll need your current one.</p>
        </div>
        <Button variant="secondary" icon="lock" onClick={start}>Change password</Button>
      </div>
      <div className="reset-actions">
        <div>
          <strong>Forgot your password? <Badge tone="good" icon="mail">Email reset</Badge></strong>
          <p>Use “Forgot password?” on the log-in page and we'll email a reset link to {activeProfile.email}.</p>
        </div>
      </div>
      {activeProfile.role === "student" && cloud.familyCode ? (
        <div className="reset-actions">
          <div>
            <strong>Family code: <span className="family-code">{formatFamilyCode(cloud.familyCode)}</span></strong>
            <p>A parent needs this code and your email to link to your account and follow your progress. Only share it with your parent.</p>
          </div>
          <Button variant="secondary" icon="clipboard" onClick={copyCode}>Copy code</Button>
        </div>
      ) : null}
      {child ? (
        <div className="reset-actions">
          <div>
            <strong>Linked to {child.name}</strong>
            <p>If {child.firstName} forgets their password, they can use “Forgot password?” on the log-in page to get a reset email.</p>
          </div>
        </div>
      ) : null}

      <Modal open={open} onClose={() => setOpen(false)} title="Change password" icon="lock" size="sm">
        <form className="password-form" onSubmit={submit} noValidate>
          <Field label="Your current password" htmlFor="cpw-current">
            <input id="cpw-current" className="input" type={show ? "text" : "password"} autoComplete="current-password"
              value={current} onChange={(e) => { setCurrent(e.target.value); setError(null); }} />
          </Field>
          <Field label="New password" htmlFor="cpw-next">
            <input id="cpw-next" className="input" type={show ? "text" : "password"} autoComplete="new-password"
              placeholder="At least 8 characters" value={next} onChange={(e) => { setNext(e.target.value); setError(null); }} />
          </Field>
          <PasswordRules password={next} />
          <Field label="Confirm new password" htmlFor="cpw-confirm">
            <input id="cpw-confirm" className="input" type={show ? "text" : "password"} autoComplete="new-password"
              value={confirm} onChange={(e) => { setConfirm(e.target.value); setError(null); }} />
          </Field>
          <label className="password-show">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords
          </label>
          {error ? <p className="login-error" role="alert"><Icon name="alert" size={14} /> {error}</p> : null}
          <div className="password-buttons">
            <Button variant="ghost" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Checking…" : "Save password"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

function LocalPasswordSettings() {
  const { state, activeProfile, activeStudent, setCredentials, toast } = useStore();
  const [mode, setMode] = useState<Mode>(null);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** A freshly made code to show once (for this account or the child's). */
  const [shownCode, setShownCode] = useState<{ code: string; email: string } | null>(null);

  if (!activeProfile) return null;
  const own = state.credentials[activeProfile.id];
  const hasCode = Boolean(state.recovery[activeProfile.id]);
  const child = activeProfile.role === "parent" && activeStudent && state.credentials[activeStudent.id] ? activeStudent : null;

  const open = (m: Mode) => {
    setMode(m);
    setCurrent("");
    setNext("");
    setConfirm("");
    setShow(false);
    setError(null);
    setShownCode(null);
  };
  const close = () => setMode(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !own) return;
    setError(null);
    if (!current) return setError("Enter your current password.");
    if (mode !== "code") {
      const problems = passwordProblems(next);
      if (problems.length) return setError(`The new password needs ${problems.join(", ")}.`);
      if (next !== confirm) return setError("The two new passwords don't match.");
    }
    setBusy(true);
    try {
      if (!(await checkPassword(current, own))) {
        playSound("error");
        return setError("Your current password isn't right.");
      }
      if (mode === "change") {
        setCredentials(activeProfile.id, { credential: await hashPassword(next) });
        playSound("success");
        toast("Password changed", "success");
        close();
      } else if (mode === "code") {
        const code = makeRecoveryCode();
        setCredentials(activeProfile.id, { recovery: await hashRecoveryCode(code) });
        playSound("success");
        setShownCode({ code, email: activeProfile.email });
      } else if (mode === "child" && child) {
        const code = makeRecoveryCode();
        setCredentials(child.id, { credential: await hashPassword(next), recovery: await hashRecoveryCode(code) });
        playSound("success");
        toast(`New password set for ${child.firstName}`, "success");
        setShownCode({ code, email: child.email });
      }
    } catch {
      setError("Your browser couldn't secure the password. Open the app at http://localhost:5173 and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!own) {
    return (
      <Callout tone="info" icon="lock" title="Demo account">
        <p>The demo profiles share the demo password shown on the log-in page, so it can't be changed. Create your own account to set a password and a recovery code.</p>
      </Callout>
    );
  }

  const title =
    mode === "change" ? "Change password" : mode === "code" ? "New recovery code" : `Set a new password for ${child?.firstName ?? "your child"}`;

  return (
    <>
      <div className="reset-actions">
        <div>
          <strong>Password</strong>
          <p>Change the password you use to log in. You'll need your current one.</p>
        </div>
        <Button variant="secondary" icon="lock" onClick={() => open("change")}>Change password</Button>
      </div>
      <div className="reset-actions">
        <div>
          <strong>
            Recovery code{" "}
            {hasCode ? <Badge tone="good" icon="check">Set</Badge> : <Badge tone="warn" icon="alert">Not set</Badge>}
          </strong>
          <p>
            {hasCode
              ? "Resets a forgotten password from the log-in page. Make a new one if you lost it; the old one stops working."
              : "You don't have one yet, so a forgotten password can't be reset. Make one now and keep it safe."}
          </p>
        </div>
        <Button variant={hasCode ? "secondary" : "primary"} icon="refresh" onClick={() => open("code")}>
          {hasCode ? "New code" : "Make a code"}
        </Button>
      </div>
      {child ? (
        <div className="reset-actions">
          <div>
            <strong>{child.firstName}'s password</strong>
            <p>If {child.firstName} forgot their password and lost their recovery code, set a new one here and pass it on.</p>
          </div>
          <Button variant="secondary" icon="users" onClick={() => open("child")}>Reset {child.firstName}'s password</Button>
        </div>
      ) : null}

      <Modal open={mode !== null} onClose={close} title={shownCode ? "Save the recovery code" : title} icon="lock" size="sm">
        {shownCode ? (
          <>
            {mode === "child" ? (
              <p className="password-note">
                <Icon name="check" size={14} /> {child?.firstName}'s new password works now. Give them this new recovery code too.
              </p>
            ) : null}
            <RecoveryCodeCard code={shownCode.code} email={shownCode.email} continueLabel="Done" onContinue={close} />
          </>
        ) : (
          <form className="password-form" onSubmit={submit} noValidate>
            <Field label="Your current password" htmlFor="pw-current"
              hint={mode === "child" ? "To keep your child's account safe, confirm it's you." : undefined}>
              <input id="pw-current" className="input" type={show ? "text" : "password"} autoComplete="current-password"
                value={current} onChange={(e) => { setCurrent(e.target.value); setError(null); }} />
            </Field>
            {mode !== "code" ? (
              <>
                <Field label={mode === "child" ? `New password for ${child?.firstName}` : "New password"} htmlFor="pw-next">
                  <input id="pw-next" className="input" type={show ? "text" : "password"} autoComplete="new-password"
                    placeholder="At least 8 characters" value={next} onChange={(e) => { setNext(e.target.value); setError(null); }} />
                </Field>
                <PasswordRules password={next} />
                <Field label="Confirm new password" htmlFor="pw-confirm">
                  <input id="pw-confirm" className="input" type={show ? "text" : "password"} autoComplete="new-password"
                    value={confirm} onChange={(e) => { setConfirm(e.target.value); setError(null); }} />
                </Field>
              </>
            ) : (
              <p className="password-note">A new code replaces the old one straight away.</p>
            )}
            <label className="password-show">
              <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords
            </label>
            {error ? <p className="login-error" role="alert"><Icon name="alert" size={14} /> {error}</p> : null}
            <div className="password-buttons">
              <Button variant="ghost" type="button" onClick={close}>Cancel</Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Checking…" : mode === "code" ? "Make new code" : "Save password"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
