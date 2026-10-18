import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getSiteOrigin, getSupabaseConfig } from "@/lib/supabase/config";
import { sameOrigin } from "@/lib/learning/requests";

export async function POST(request: Request) {
  if (!getSupabaseConfig()) return new Response("Sign-in is not configured", { status: 503 });
  const origin = getSiteOrigin();
  if (!sameOrigin(request, origin)) return new Response("Forbidden", { status: 403 });
  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) return new Response("Could not sign out. Please try again.", { status: 503 });
  return NextResponse.redirect(`${origin}/learning/login`, 303);
}
