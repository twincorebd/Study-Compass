import { useState, type FormEvent } from "react";
import { navigate } from "../app/router";
import type { Grade, Role } from "../types";
import { useStore } from "../state/store";
import { Icon } from "../components/Icon";
import { Button, Field } from "../components/ui";
import { HumanCheck } from "../components/HumanCheck";
import { RecoveryCodeCard } from "../components/RecoveryCode";
import { EMAIL_PATTERN, hashPassword, hashRecoveryCode, makeRecoveryCode, passwordProblems } from "../lib/password";
import { AuthHero, NEW_ACCOUNT_KEY } from "./SignIn";
import { PasswordRules } from "./ResetPassword";
import { appUrl, authMessage, cloudEnabled, supabase } from "../lib/supabase";
import { playSound } from "../lib/sound";

const GRADES: Grade[] = [5, 7, 10];

export function SignUpPage() {
  const { createAccount } = useStore();
  const [role, setRole] = useState<Role>("student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [grade, setGrade] = useState<Grade>(7);
  const [childEmail, setChildEmail] = useState("");
  /** Cloud accounts: the code from the child's Settings that lets a parent link. */
  const [familyCode, setFamilyCode] = useState("");
  /** Cloud accounts: the email a confirmation link was sent to. */
  const [checkEmail, setCheckEmail] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [human, setHuman] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** After the account is made: its one-time recovery code, shown before going to log in. */
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);

  const problems = passwordProblems(password);
  const clear = () => setError(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const trimmedName = name.trim();
    if (trimmedName.length < 2) return setError(cloudEnabled ? "Enter your full name." : "Enter a display name (a nickname is fine).");
    if (!EMAIL_PATTERN.test(email.trim())) return setError("Enter a valid email address.");
    if (role === "parent" && !EMAIL_PATTERN.test(childEmail.trim())) return setError("Enter your child's Study Compass email.");
    if (problems.length) return setError(`Your password needs ${problems.join(", ")}.`);
    if (password !== confirm) return setError("The two passwords don't match.");
    if (!human) return setError("Tick “I'm not a robot” and finish the picture check first.");
    if (honeypot) {
      setHuman(false);
      return setError("Something went wrong. Please try again.");
    }

    const code = familyCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (supabase && role === "parent" && code.length !== 8) return setError("Enter the 8-character family code from your child's Settings.");

    if (supabase) {
      setBusy(true);
      try {
        const typedEmail = email.trim().toLowerCase();
        const typedChild = childEmail.trim().toLowerCase();
        if (role === "parent") {
          const { data: linked, error: failed } = await supabase.rpc("check_family_link", { child_email: typedChild, code });
          if (failed || !linked) {
            setHuman(false);
            playSound("error");
            return setError(failed
              ? authMessage(failed)
              : "That email and family code don't match a student account. Your child can find the code in their Settings.");
          }
        }
        const { data, error: failed } = await supabase.auth.signUp({
          email: typedEmail,
          password,
          options: {
            emailRedirectTo: appUrl(),
            data: {
              role,
              name: trimmedName,
              grade: role === "student" ? grade : null,
              child_email: role === "parent" ? typedChild : null,
              family_code: role === "parent" ? code : null,
            },
          },
        });
        if (failed || (data.user && data.user.identities?.length === 0)) {
          setHuman(false);
          playSound("error");
          return setError(failed ? authMessage(failed) : "An account with that email already exists. Log in instead.");
        }
        setPassword("");
        setConfirm("");
        playSound("signup");
        // With a session the app opens the new account by itself; otherwise the email needs confirming first.
        if (!data.session) setCheckEmail(typedEmail);
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    try {
      const credential = await hashPassword(password);
      const code = makeRecoveryCode();
      const recovery = await hashRecoveryCode(code);
      const result = createAccount({
        role,
        name: trimmedName,
        email,
        grade: role === "student" ? grade : undefined,
        childEmail: role === "parent" ? childEmail : undefined,
        credential,
        recovery,
      });
      if (!result.ok) {
        setHuman(false);
        setError(result.error);
        return;
      }
      setPassword("");
      setConfirm("");
      setRecoveryCode(code);
    } catch {
      setError("Your browser couldn't secure the password. Open the app at http://localhost:5173 and try again.");
    } finally {
      setBusy(false);
    }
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
            <h2>{checkEmail ? "Check your inbox" : recoveryCode ? "Account created" : "Create your account"}</h2>
            <p>
              {checkEmail
                ? "One last step: confirm your email address, then log in."
                : recoveryCode
                ? "One last step: keep your recovery code so you can reset your password if you ever forget it."
                : cloudEnabled
                  ? "Make your own Study Compass login. It takes a minute, and your work is saved to your account so it follows you to any device."
                  : "Make your own Study Compass login. It takes a minute and everything stays in this browser."}
            </p>
          </header>

          {checkEmail ? (
            <div className="login-card">
              <p className="login-created" role="status"><Icon name="mail" size={14} /> Confirmation email sent</p>
              <p className="reset-sent">
                We sent a link to <strong>{checkEmail}</strong>. Open it to confirm your account (best in this browser), then log in.
                It can take a minute to arrive; check your spam folder too.
              </p>
              <Button full iconAfter="arrow-right" onClick={() => {
                sessionStorage.setItem(NEW_ACCOUNT_KEY, checkEmail);
                navigate("/signin");
              }}>Go to log in</Button>
            </div>
          ) : recoveryCode ? (
            <div className="login-card">
              <RecoveryCodeCard
                code={recoveryCode}
                email={email.trim().toLowerCase()}
                continueLabel="Go to log in"
                onContinue={() => {
                  sessionStorage.setItem(NEW_ACCOUNT_KEY, email.trim().toLowerCase());
                  navigate("/signin");
                }}
              />
            </div>
          ) : (
          <form className="login-card" onSubmit={submit} noValidate>
            {!cloudEnabled ? (
              <p className="signup-demo-notice" role="note">
                <Icon name="alert" size={14} /> This is a demo. Use a made-up name and email, and a password you do not use anywhere else. Everything stays in this browser.
              </p>
            ) : null}
            <div className="signup-roles" role="radiogroup" aria-label="I am a">
              {(["student", "parent"] as Role[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={role === option}
                  className={`signup-role ${role === option ? "is-active" : ""}`}
                  onClick={() => { setRole(option); clear(); }}
                >
                  <Icon name={option === "student" ? "graduation" : "home"} size={18} />
                  <span>
                    <strong>{option === "student" ? "I'm a student" : "I'm a parent"}</strong>
                    <em>{option === "student" ? "Plan, practise and track progress" : "Follow your child's progress"}</em>
                  </span>
                </button>
              ))}
            </div>

            <Field label={cloudEnabled ? "Full name" : "Display name"} htmlFor="signup-name" hint={cloudEnabled ? undefined : "A nickname is fine."}>
              <input id="signup-name" className="input" autoComplete={cloudEnabled ? "name" : "off"} placeholder="e.g. Sam Patel"
                value={name} onChange={(e) => { setName(e.target.value); clear(); }} />
            </Field>

            <Field label="Email" htmlFor="signup-email">
              <input id="signup-email" className="input" type="email" autoComplete={cloudEnabled ? "email" : "off"} placeholder="you@school.com"
                value={email} onChange={(e) => { setEmail(e.target.value); clear(); }} />
            </Field>

            {role === "student" ? (
              <Field label="Grade" htmlFor="signup-grade" hint="Sets your notes, quizzes and layout. You can change it later in Settings.">
                <select id="signup-grade" className="input" value={grade} onChange={(e) => setGrade(Number(e.target.value) as Grade)}>
                  {GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
                </select>
              </Field>
            ) : (
              <>
                <Field label="Your child's Study Compass email" htmlFor="signup-child"
                  hint={cloudEnabled ? "Your child needs a student account first." : "Your child needs a student account first. Demo child: ava.reyes@glentech.school"}>
                  <input id="signup-child" className="input" type="email" autoComplete="off" placeholder="child@school.com"
                    value={childEmail} onChange={(e) => { setChildEmail(e.target.value); clear(); }} />
                </Field>
                {cloudEnabled ? (
                  <Field label="Family code" htmlFor="signup-family" hint="Your child finds it in Settings, under Password and account. It keeps strangers from linking to their account.">
                    <input id="signup-family" className="input recovery-input" autoComplete="off" spellCheck={false} placeholder="XXXX-XXXX" maxLength={12}
                      value={familyCode} onChange={(e) => { setFamilyCode(e.target.value.toUpperCase()); clear(); }} />
                  </Field>
                ) : null}
              </>
            )}

            <Field label="Password" htmlFor="signup-password">
              <div className="login-password">
                <input id="signup-password" className="input" type={showPassword ? "text" : "password"} autoComplete="new-password"
                  placeholder="At least 8 characters" value={password} onChange={(e) => { setPassword(e.target.value); clear(); }} />
                <button type="button" className="login-reveal" onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                  <Icon name="eye" size={16} />
                </button>
              </div>
            </Field>
            <PasswordRules password={password} />

            <Field label="Confirm password" htmlFor="signup-confirm">
              <input id="signup-confirm" className="input" type={showPassword ? "text" : "password"} autoComplete="new-password"
                placeholder="Type it again" value={confirm} onChange={(e) => { setConfirm(e.target.value); clear(); }} />
            </Field>

            <input className="login-hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
              value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
            <HumanCheck verified={human} onChange={setHuman} />

            {error ? (
              <p className="login-error" role="alert">
                <Icon name="alert" size={14} /> {error}
              </p>
            ) : null}
            <Button type="submit" full iconAfter="arrow-right" disabled={busy}>
              {busy ? "Creating account…" : "Create account"}
            </Button>
            <p className="login-demo">
              Already have an account?{" "}
              <button type="button" onClick={() => navigate("/signin")}>Log in</button>
            </p>
          </form>
          )}

          <footer className="signin-foot">
            <p>
              <Icon name="lock" size={14} /> {cloudEnabled
                ? "Your password is checked by Supabase Auth and stored only as a hash, never as plain text."
                : "Your password is stored only as a salted hash on this device, never as plain text."}
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
