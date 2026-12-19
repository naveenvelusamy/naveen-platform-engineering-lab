import { redirect } from "next/navigation";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createSupabaseServer } from "@/lib/supabase/server";
import LearningNotice from "../learning-notice";
import styles from "../../topics/python-setup/lesson-lab.module.css";

export const metadata = { title: "Sign in to Learning Lab | Naveen Velusamy" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const configured = Boolean(getSupabaseConfig());
  if (configured) {
    const supabase = await createSupabaseServer();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) redirect("/topics/python-setup");
  }
  const { error } = await searchParams;
  return <LearningNotice title="Your learning, saved">
    <p>Sign in with Google to open the Python learning lab and keep your completed lessons, quizzes, and exercise reviews across visits and devices.</p>
    <p>The portfolio is open to everyone. Your Python code runs in your browser; code and program input are not stored with your progress.</p>
    {error ? <p role="alert">Sign-in could not be completed. Please try again.</p> : null}
    {configured ? <form action="/learning/auth/start" method="post">
      <button className={styles.primaryButton} type="submit">Continue with Google</button>
    </form> : <p role="status">Learning lab sign-in is being set up. Please check back soon.</p>}
  </LearningNotice>;
}
