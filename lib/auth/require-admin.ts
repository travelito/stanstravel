import { redirect } from "next/navigation";
import { createClient } from "@/lib/auth/supabase-server";
import { isAdminUserId } from "@/lib/admin";

/**
 * Re-check administrator identity inside every privileged Server Action.
 * Middleware protects /admin routes, while this guard protects the action
 * itself if it is invoked independently of normal page navigation.
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims as { sub?: string } | undefined;

  if (error || !isAdminUserId(claims?.sub)) {
    redirect("/admin/login");
  }

  return supabase;
}
