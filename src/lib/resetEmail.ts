/**
 * Email-link password reset.
 *
 * Accounts live in this browser, so the page makes a random one-time token,
 * keeps only its SHA-256 hash (with the account and a 30-minute expiry) in
 * localStorage, and asks the dev server (`/api/reset-email` in vite.config.ts)
 * to email the link. Locally that email lands in the mail catcher
 * (`npm run mail`, inbox at http://localhost:8025). The link only works in the
 * same browser, because that's where the account and token hash are.
 */

import { hasSubtle, sha256Bytes } from "./sha256";

const TOKENS_KEY = "study-compass:reset-tokens";
const LIFETIME_MS = 30 * 60_000;

/** The local inbox on the computer running the dev server (same host the app was opened from). */
export const MAIL_INBOX_URL = typeof location !== "undefined" && location.hostname ? `http://${location.hostname}:8025` : "http://localhost:8025";

interface TokenRecord {
  profileId: string;
  email: string;
  expires: number;
}

type Tokens = Record<string, TokenRecord>;

function toHex(bytes: ArrayBuffer | Uint8Array): string {
  return Array.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function sha256(text: string): Promise<string> {
  if (!hasSubtle()) return toHex(sha256Bytes(new TextEncoder().encode(text)));
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

function readTokens(): Tokens {
  try {
    const parsed = JSON.parse(localStorage.getItem(TOKENS_KEY) ?? "{}");
    if (!parsed || typeof parsed !== "object") return {};
    // Drop expired links while reading.
    const now = Date.now();
    return Object.fromEntries(Object.entries(parsed as Tokens).filter(([, record]) => record && record.expires > now));
  } catch {
    return {};
  }
}

function writeTokens(tokens: Tokens): void {
  localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
}

export type SendResult = { ok: true } | { ok: false; reason: "smtp" | "wait" | "busy" | "network" | "other" };

/** Makes a new link for this account (older unused links stop working) and asks the server to email it. */
export async function sendResetEmail(profileId: string, email: string): Promise<SendResult> {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const hash = await sha256(token);
  try {
    const response = await fetch("/api/reset-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to: email, token }),
    });
    if (response.ok) {
      // Only now replace the account's older link, so a refused send never breaks a link already emailed.
      const tokens = Object.fromEntries(Object.entries(readTokens()).filter(([, record]) => record.profileId !== profileId));
      tokens[hash] = { profileId, email, expires: Date.now() + LIFETIME_MS };
      writeTokens(tokens);
      return { ok: true };
    }
    const body = (await response.json().catch(() => ({}))) as { reason?: string };
    const reason = body.reason === "smtp" || body.reason === "wait" || body.reason === "busy" ? body.reason : "other";
    return { ok: false, reason };
  } catch {
    return { ok: false, reason: "network" };
  }
}

/** The account a link belongs to, or null if it is unknown, used or expired. */
export async function findResetToken(token: string): Promise<TokenRecord | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  return readTokens()[await sha256(token)] ?? null;
}

/** Uses up a link (and any other open link for the same account). */
export async function consumeResetToken(token: string): Promise<void> {
  const record = await findResetToken(token);
  if (!record) return;
  writeTokens(Object.fromEntries(Object.entries(readTokens()).filter(([, r]) => r.profileId !== record.profileId)));
}

let availability: Promise<boolean> | null = null;

/**
 * True when this copy of the app runs on the dev or preview server that can
 * send reset emails. A static copy (such as a shared online build) has no
 * server, so the page offers only the recovery code there.
 */
export function emailResetAvailable(): Promise<boolean> {
  availability ??= fetch("/api/reset-email", { method: "GET", cache: "no-store" })
    .then(async (response) => response.status === 405 && (await response.json().catch(() => ({})))?.reason === "method")
    .catch(() => false);
  return availability;
}
