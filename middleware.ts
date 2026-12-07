import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { pickLocale } from "@/lib/language";
import { isAdminUserId } from "@/lib/admin";

// Handles the bare domain redirect and protects the admin area.
// Public content pages never pass through the admin authorization check.
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = `/${pickLocale(request.headers.get("accept-language"))}`;
    const redirect = NextResponse.redirect(url, 307);
    redirect.headers.set("Vary", "Accept-Language");
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }

  // Let the admin layout render the public login screen without applying
  // the protected dashboard shell to that route.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-admin-login-route", pathname === "/admin/login" ? "1" : "0");
  let response = NextResponse.next({ request: { headers: requestHeaders } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          requestHeaders.set("cookie", request.cookies.toString());
          response = NextResponse.next({ request: { headers: requestHeaders } });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getClaims() validates the JWT signature; the subject identifies the account.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims as { sub?: string } | undefined;
  const isLoggedIn = Boolean(claims?.sub);
  const isAdmin = isAdminUserId(claims?.sub);

  if (pathname === "/admin/login") {
    if (isAdmin) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return response;
  }

  if (!isAdmin) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    if (isLoggedIn) url.searchParams.set("error", "У этой учётной записи нет прав администратора");
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/", "/admin", "/admin/:path*"],
};
