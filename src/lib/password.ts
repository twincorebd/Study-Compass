import type { Credential } from "../types";
import { hasSubtle, pbkdf2Sha256 } from "./sha256";

/**
 * Passwords for accounts made on the sign-up page.
 *
 * Only a salted PBKDF2-SHA-256 hash is stored (in localStorage, with the rest
 * of the app's data); the password itself is never saved. The fictional demo
 * accounts keep the shared demo password instead.
 */

const ITERATIONS = 150_000;

function toHex(bytes: ArrayBuffer | Uint8Array): string {
  return Array.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<string> {
  // On http://<IP> from another device there is no WebCrypto; the JS version gives the same hash.
  if (!hasSubtle()) return toHex(pbkdf2Sha256(new TextEncoder().encode(password), salt, iterations));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return toHex(bits);
}

export async function hashPassword(password: string): Promise<Credential> {
  const salt = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  return { salt: toHex(salt), hash: await derive(password, salt, ITERATIONS), iterations: ITERATIONS };
}

export async function checkPassword(password: string, credential: Credential): Promise<boolean> {
  const hash = await derive(password, fromHex(credential.salt), credential.iterations);
  // Compare every character so the time taken does not reveal where they differ.
  if (hash.length !== credential.hash.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ credential.hash.charCodeAt(i);
  return diff === 0;
}

/** Returns what is still missing from a new password, or an empty list when it is strong enough. */
export function passwordProblems(password: string): string[] {
  const problems: string[] = [];
  if (password.length < 8) problems.push("at least 8 characters");
  if (!/[a-z]/i.test(password)) problems.push("a letter");
  if (!/\d/.test(password)) problems.push("a number");
  return problems;
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ----------------------------- Password reset ------------------------------ */
// There is no email server, so a forgotten password is reset with a one-time
// recovery code shown when the account is made (and again after each reset).
// Like the password, only a salted hash of the code is stored.

/** Letters and digits that can't be mistaken for each other (no 0/O, 1/I/L). */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** A new recovery code such as "K7QF-2M9X-PL4D" (about 59 bits). */
export function makeRecoveryCode(): string {
  const chars: string[] = [];
  const limit = 256 - (256 % CODE_ALPHABET.length); // reject bytes that would bias the pick
  while (chars.length < 12) {
    for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
      if (byte < limit && chars.length < 12) chars.push(CODE_ALPHABET[byte % CODE_ALPHABET.length]);
    }
  }
  return [0, 4, 8].map((i) => chars.slice(i, i + 4).join("")).join("-");
}

/** Upper-cases the code and drops spaces and dashes, so any typing style matches. */
export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function hashRecoveryCode(code: string): Promise<Credential> {
  return hashPassword(normalizeRecoveryCode(code));
}

export function checkRecoveryCode(code: string, credential: Credential): Promise<boolean> {
  return checkPassword(normalizeRecoveryCode(code), credential);
}

/** Wrong recovery codes per email: 5 tries, then a 5-minute wait. */
const ATTEMPTS_KEY = "study-compass:reset-attempts";
const MAX_ATTEMPTS = 5;
const LOCK_MS = 5 * 60_000;

type Attempts = Record<string, { count: number; until: number }>;

function readAttempts(): Attempts {
  try {
    const parsed = JSON.parse(localStorage.getItem(ATTEMPTS_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

/** Minutes left before this email may try again, or 0 when it is not locked. */
export function resetLockMinutes(email: string): number {
  const entry = readAttempts()[email];
  if (!entry || entry.until <= Date.now()) return 0;
  return Math.ceil((entry.until - Date.now()) / 60_000);
}

/** Counts a failed try; returns the tries left (0 means it is now locked). */
export function recordResetFailure(email: string): number {
  const all = readAttempts();
  const current = all[email] && all[email].until <= Date.now() && all[email].count >= MAX_ATTEMPTS ? undefined : all[email];
  const count = (current?.count ?? 0) + 1;
  all[email] = { count, until: count >= MAX_ATTEMPTS ? Date.now() + LOCK_MS : 0 };
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(all));
  return Math.max(0, MAX_ATTEMPTS - count);
}

export function clearResetFailures(email: string): void {
  const all = readAttempts();
  delete all[email];
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(all));
}
