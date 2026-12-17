import { NextResponse, type NextRequest } from "next/server";
import { adminSupabase, isAllowedEmail, serverSupabase } from "@/lib/supabase/server";

/** Google sends you back here after sign-in. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const to = (path: string) => NextResponse.redirect(new URL(path, url.origin));

  if (!code) return to("/login?error=no-code");

  const supabase = await serverSupabase();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.session) return to("/login?error=sign-in-failed");

  const { session } = data;
  if (!isAllowedEmail(session.user.email)) {
    await supabase.auth.signOut();
    return to("/login?error=not-allowed");
  }

  // Keep Google's refresh token on the server so Calendar sync works without re-signing in.
  if (session.provider_refresh_token) {
    await adminSupabase()
      .from("google_tokens")
      .upsert({
        user_id: session.user.id,
        email: session.user.email,
        refresh_token: session.provider_refresh_token,
        updated_at: new Date().toISOString(),
      });
  }

  return to("/");
}
