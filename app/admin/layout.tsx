import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/auth/supabase-server";
import { isAdminUserId } from "@/lib/admin";
import Link from "next/link";
import { signOut } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/AdminNav";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: "StansTravel — Админка",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // The login page is public and must not be wrapped in the protected dashboard.
  // Middleware marks this route on the forwarded request.
  if (headers().get("x-admin-login-route") === "1") {
    return (
      <html lang="ru">
        <body className="font-body min-h-screen flex flex-col bg-plaster text-ink">
          {children}
        </body>
      </html>
    );
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims as { sub?: string; email?: string } | undefined;

  if (!isAdminUserId(claims?.sub)) {
    redirect(`/admin/login?error=${encodeURIComponent("У этой учётной записи нет прав администратора")}`);
  }

  const email = claims?.email;

  let pendingReviews = 0;
  if (email) {
    const { count } = await supabase
      .from("reviews")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    pendingReviews = count ?? 0;
  }

  return (
    <html lang="ru">
      <body className="font-body min-h-screen flex flex-col bg-plaster text-ink">
        <header className="border-b border-ink/10">
          <div className="mx-auto max-w-5xl px-6 py-4 flex items-center justify-between">
            <Link href="/admin" className="font-display text-lg tracking-tight hover:text-turquoise">
              StansTravel — Админка
            </Link>
            {email && (
              <form action={signOut} className="flex items-center gap-3 font-mono text-sm">
                <span className="text-ink/60">{email}</span>
                <button type="submit" className="text-turquoise hover:text-indigo">
                  Выйти
                </button>
              </form>
            )}
          </div>
        </header>
        <AdminNav pendingReviews={pendingReviews} />
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
