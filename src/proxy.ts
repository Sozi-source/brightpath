import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/learn", "/library", "/admin", "/supervisor", "/studio"];
const CANONICAL_HOST = "www.tvethub.co.ke";
const APEX_HOST = "tvethub.co.ke";

export async function proxy(request: NextRequest) {
  const hostHeader = (request.headers.get("host") || request.nextUrl.hostname || "")
    .split(":")[0]
    .toLowerCase();

  // Consolidate apex domain -> canonical www host with a permanent redirect
  if (hostHeader === APEX_HOST) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.protocol = "https:";
    redirectUrl.hostname = CANONICAL_HOST;
    redirectUrl.port = "";
    return NextResponse.redirect(redirectUrl, 308);
  }

  const path = request.nextUrl.pathname;
  const rawRef = request.nextUrl.searchParams.get("ref");
  const normalizedRef = rawRef
    ? rawRef
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, "")
    : "";
  const validRef =
    normalizedRef.length >= 4 && normalizedRef.length <= 24 ? normalizedRef : "";

  const attachRefCookie = (res: NextResponse) => {
    if (validRef) {
      res.cookies.set("bp_ref", validRef, {
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
        sameSite: "lax",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
      });
    }
    return res;
  };

  // Redirect legacy /trainer and stray /& URLs to eliminate 404s
  if (path === "/trainer" || path.startsWith("/trainer/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/studio";
    return attachRefCookie(NextResponse.redirect(url, 308));
  }
  if (path === "/&" || path === "/%26") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return attachRefCookie(NextResponse.redirect(url, 308));
  }

  const isProtected = PROTECTED.some((p) => path.startsWith(p));
  const hasSupabaseCookie = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));

  // Skip Supabase auth roundtrip for crawlers & anonymous visitors on public routes
  if (!isProtected && !hasSupabaseCookie) {
    return attachRefCookie(NextResponse.next({ request }));
  }

  let response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items) => {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return attachRefCookie(NextResponse.redirect(url));
  }
  return attachRefCookie(response);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|opengraph-image|logo/|api/paystack/webhook|api/mpesa/callback).*)",
  ],
};
