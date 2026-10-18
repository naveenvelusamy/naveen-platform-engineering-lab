import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "./config";

export async function createSupabaseServer() {
  const config = getSupabaseConfig();
  if (!config) throw new Error("Learning lab authentication is not configured");
  const store = await cookies();
  return createServerClient(config.url, config.key, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.SITE_URL?.startsWith("https:") === true },
    cookies: {
      getAll: () => store.getAll(),
      setAll(values) {
        // Server Components cannot set cookies. Proxy refreshes them beforehand.
        try { values.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* Read-only render context. */ }
      },
    },
  });
}
