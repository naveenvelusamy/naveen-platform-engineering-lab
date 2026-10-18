import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { readProgress } from "@/lib/learning/progress";
import LearningNotice from "../../learning/learning-notice";
import LessonLab from "./lesson-lab";

export const metadata = {
  title: "Python Fundamentals | Naveen Velusamy",
  description: "Learn Python fundamentals with runnable examples, DevOps exercises, progressive hints, and explained quizzes.",
};
export const dynamic = "force-dynamic";

export default async function PythonSetupPage() {
  if (!getSupabaseConfig()) redirect("/learning/login");
  const supabase = await createSupabaseServer();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/learning/login");
  const { data, error } = await supabase.from("learning_progress")
    .select("kind,item_id").eq("user_id", user.id).eq("course_id", "python-fundamentals");
  // Never replace existing progress with an empty state when loading fails.
  if (error) return <LearningNotice title="Your progress could not load">
    <p>Your saved progress has not been changed. Please try loading the lab again.</p>
    <a href="/topics/python-setup">Retry loading the lab</a>
    <form action="/learning/auth/signout" method="post"><button type="submit">Sign out</button></form>
  </LearningNotice>;
  const name = user.user_metadata.full_name;
  return <LessonLab key={user.id} accountId={user.id} initialProgress={readProgress(data ?? [])} learnerName={typeof name === "string" ? name : user.email ?? "Learner"} />;
}
