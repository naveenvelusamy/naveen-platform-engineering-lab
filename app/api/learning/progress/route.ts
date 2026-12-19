import { createSupabaseServer } from "@/lib/supabase/server";
import { getSiteOrigin, getSupabaseConfig } from "@/lib/supabase/config";
import { parseProgressChange } from "@/lib/learning/progress";
import { sameOrigin, matchesRenderedAccount } from "@/lib/learning/requests";
import { lessons } from "@/app/topics/python-setup/content/chapter-one";
import { legacyLessons } from "@/app/topics/python-setup/content/legacy-lessons";

export async function POST(request: Request) {
  if (!getSupabaseConfig()) return Response.json({ error: "Saving is not configured" }, { status: 503 });
  if (!sameOrigin(request, getSiteOrigin())) return Response.json({ error: "Forbidden" }, { status: 403 });
  const supabase = await createSupabaseServer();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return Response.json({ error: "Please sign in again" }, { status: 401 });
  if (!matchesRenderedAccount(request, user.id)) return Response.json({ error: "The signed-in account changed. Reload the lab before continuing." }, { status: 409 });
  const text = await request.text();
  if (text.length > 2048) return Response.json({ error: "Request too large" }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(text); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const change = parseProgressChange(body, [...lessons, ...legacyLessons]);
  if (!change) return Response.json({ error: "Invalid progress change" }, { status: 400 });
  const record = { user_id: user.id, course_id: "python-fundamentals", kind: change.kind, item_id: change.itemId };
  const { error } = change.checked
    ? await supabase.from("learning_progress").upsert({ ...record, updated_at: new Date().toISOString() })
    : await supabase.from("learning_progress").delete().match(record);
  if (error) return Response.json({ error: "Could not save progress. Please retry." }, { status: 503 });
  return Response.json({ saved: true }, { headers: { "Cache-Control": "private, no-store" } });
}
