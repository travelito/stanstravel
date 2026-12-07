"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/auth/supabase-server";
import { isAdminUserId } from "@/lib/admin";

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/admin/login?error=${encodeURIComponent("Неверный email или пароль")}`);
  }

  if (!isAdminUserId(data.user?.id)) {
    await supabase.auth.signOut();
    redirect(`/admin/login?error=${encodeURIComponent("У этой учётной записи нет прав администратора")}`);
  }

  redirect("/admin");
}
