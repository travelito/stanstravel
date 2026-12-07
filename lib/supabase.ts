import { createClient } from "@supabase/supabase-js";

// Public, read-only client — used only for server-side rendering of
// public tour/excursion content. Safe to expose: the anon key only
// allows SELECT queries, per the RLS policies set on the database.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Next.js keeps database answers in its Data Cache, even across deployments.
// Without a time limit, rows added directly in Supabase (not through /admin)
// never appeared on the site. Answers are now re-read at most once an hour;
// saving in /admin still refreshes pages at once.
const REFRESH_SECONDS = 3600;

export const supabase = createClient(supabaseUrl, supabaseKey, {
  global: {
    fetch: (input, init) => fetch(input, { ...init, next: { revalidate: REFRESH_SECONDS } }),
  },
});
