import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Optional cloud mode. With VITE_SUPABASE_URL and a public key in .env, accounts
 * and their data live in Supabase; without them the app stays fully in this browser.
 * The publishable/anon key is meant to be public: Row Level Security protects the data.
 */
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const key = (
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ??
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
)?.trim();

export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: {
          // Links come back as ?code=… so they don't clash with the #/page router.
          flowType: "pkce",
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    : null;

export const cloudEnabled = supabase !== null;

/** Where Supabase email links (confirm sign-up, reset password) send people back to. */
export function appUrl(): string {
  return `${window.location.origin}${window.location.pathname}`;
}

/** Row of the `profiles` table (see supabase/schema.sql). */
export interface CloudProfileRow {
  id: string;
  role: "student" | "parent";
  name: string;
  email: string;
  grade: number | null;
  linked_student_id: string | null;
  family_code: string | null;
}

/** Turns Supabase Auth errors into plain sentences for the forms. */
export function authMessage(error: { message?: string; code?: string; status?: number } | null | undefined): string {
  const text = (error?.message ?? "").toLowerCase();
  const code = error?.code ?? "";
  if (code === "invalid_credentials" || text.includes("invalid login")) return "That email and password don't match an account.";
  if (code === "email_not_confirmed" || text.includes("not confirmed")) return "Confirm your email first: open the link we sent you, then log in.";
  if (code === "user_already_exists" || text.includes("already registered")) return "An account with that email already exists. Log in instead.";
  if (code === "weak_password" || text.includes("password should")) return "Choose a stronger password.";
  if (code === "same_password") return "Pick a password that is different from your current one.";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || error?.status === 429 || text.includes("rate limit"))
    return "Too many emails or attempts just now. Wait a few minutes and try again.";
  if (text.includes("database error saving new user")) return "We couldn't create the account. Check the details and try again.";
  if (text.includes("failed to fetch") || text.includes("network")) return "Couldn't reach the Study Compass server. Check your connection.";
  return "Something went wrong. Please try again.";
}
