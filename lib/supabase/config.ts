export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  try { getSiteOrigin(); } catch { return null; }
  return { url, key };
}

export function getSiteOrigin() {
  const value = process.env.SITE_URL;
  if (!value) throw new Error("SITE_URL is required for learning lab authentication");
  const url = new URL(value);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) {
    throw new Error("SITE_URL must use HTTPS, or localhost HTTP for development");
  }
  return url.origin;
}
