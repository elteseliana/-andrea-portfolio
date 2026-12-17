"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/AppShell";
import { supabase } from "@/lib/supabase/client";

const ERRORS: Record<string, string> = {
  "not-allowed": "This planner belongs to someone else — that Google account can't open it.",
  "sign-in-failed": "Sign-in didn't finish. Try again?",
  "no-code": "Google didn't send us back properly. Try again?",
};

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
].join(" ");

export function LoginCard() {
  const params = useSearchParams();
  const error = params.get("error");
  const [busy, setBusy] = useState(false);

  async function signIn() {
    setBusy(true);
    await supabase().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        scopes: GOOGLE_SCOPES,
        // offline + consent → Google gives us a refresh token for Calendar sync
        queryParams: { access_type: "offline", prompt: "consent" },
      },
    });
  }

  return (
    <div className="card frame relative w-full max-w-sm overflow-hidden text-center">
      <div className="awning h-9" aria-hidden />
      <div className="scallops" aria-hidden />
      <div className="px-8 pb-8 pt-4">
      <div className="mx-auto mb-3 w-fit">
        <Logo size={56} />
      </div>
      <h1 className="text-ink">
        <span className="font-script block text-[3.2rem] leading-none text-green-deep">Life</span>
        <span className="title-serif block text-[2rem] uppercase tracking-[0.18em]">Planner</span>
      </h1>
      <p className="mt-2 text-sm text-muted">Everything, beautifully in one place.</p>

      {error && (
        <p className="mt-5 rounded-2xl bg-rose-soft px-3 py-2 text-sm text-rose-deep">
          {ERRORS[error] ?? "Something went wrong. Try again?"}
        </p>
      )}

      <button
        onClick={signIn}
        disabled={busy}
        className="mt-7 flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-line bg-card px-5 font-semibold text-ink shadow-sm transition hover:shadow-md active:scale-[0.98] disabled:opacity-60"
      >
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
        {busy ? "Opening Google…" : "Sign in with Google"}
      </button>
      <p className="mt-4 text-xs text-faint">Private planner · one account only</p>
      </div>
    </div>
  );
}
