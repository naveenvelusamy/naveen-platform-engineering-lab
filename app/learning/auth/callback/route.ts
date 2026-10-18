import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getSiteOrigin, getSupabaseConfig } from "@/lib/supabase/config";

export async function GET(request: Request) {
  if (!getSupabaseConfig()) return new Response("Sign-in is not configured", { status: 503 });
  const origin = getSiteOrigin();
  const code = new URL(request.url).searchParams.get("code");
  if (code) {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/topics/python-setup`, 303);
  }
  return NextResponse.redirect(`${origin}/learning/login?error=signin`, 303);
}
