import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getSiteOrigin, getSupabaseConfig } from "@/lib/supabase/config";
import { sameOrigin } from "@/lib/learning/requests";

export async function POST(request: Request) {
  if (!getSupabaseConfig()) return new Response("Sign-in is not configured", { status: 503 });
  const origin = getSiteOrigin();
  if (!sameOrigin(request, origin)) return new Response("Forbidden", { status: 403 });
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/learning/auth/callback`, queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) return NextResponse.redirect(`${origin}/learning/login?error=signin`, 303);
  return NextResponse.redirect(data.url, 303);
}
