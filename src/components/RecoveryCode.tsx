import { useState } from "react";
import { Icon } from "./Icon";
import { Button, Checkbox } from "./ui";
import { playSound } from "../lib/sound";

/**
 * Shows a new recovery code once, with copy and download buttons. The code is
 * never stored in plain text, so this is the only time anyone can see it.
 */
export function RecoveryCodeCard({
  code,
  email,
  continueLabel = "Continue",
  onContinue,
}: {
  code: string;
  email: string;
  continueLabel?: string;
  onContinue: () => void;
}) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setSaved(true);
      playSound("success");
    } catch {
      setCopied(false);
    }
  };

  const download = () => {
    const text = [
      "Study Compass recovery code",
      "",
      `Account: ${email}`,
      `Code:    ${code}`,
      "",
      "Use it on the log-in page under \"Forgot password?\" to set a new password.",
      "Each code works once; you get a new one after every reset.",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "study-compass-recovery-code.txt";
    link.click();
    URL.revokeObjectURL(url);
    setSaved(true);
  };

  return (
    <div className="recovery-card">
      <p className="recovery-lead">
        <Icon name="lock" size={16} />
        <span>
          Save this <strong>recovery code</strong>. If you forget your password, it is the only way to set a new one.
          It won't be shown again.
        </span>
      </p>
      <output className="recovery-code" aria-label={`Recovery code ${code.split("").join(" ")}`}>{code}</output>
      <div className="recovery-actions">
        <Button variant="secondary" icon={copied ? "check" : "clipboard"} onClick={copy}>
          {copied ? "Copied" : "Copy code"}
        </Button>
        <Button variant="secondary" icon="book" onClick={download}>Download as a file</Button>
      </div>
      <Checkbox checked={saved} onChange={setSaved} label="I've saved my recovery code somewhere safe" />
      <Button full iconAfter="arrow-right" disabled={!saved} onClick={onContinue}>{continueLabel}</Button>
    </div>
  );
}
