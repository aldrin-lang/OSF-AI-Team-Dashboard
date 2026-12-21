import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { OPEN_VIEW, VIEW_COOKIE, hasViewPass } from "@/lib/open-view";

// Next.js 16: this file is `proxy.ts` (formerly `middleware.ts`); runtime is nodejs.
// /api/cron, /api/webhooks, /api/health and /api/sync are called by Vercel Cron, GHL, uptime
// monitors and the sheet-sync Apps Script, which have no login cookie. Each checks its own secret.
const PUBLIC_PATHS = [
  "/login",
  "/auth",
  "/api/public-config",
  "/inactive",
  "/api/cron",
  "/api/webhooks",
  "/api/health",
  "/api/sync",
  "/view",
  "/robots.txt",
];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  // If env isn't wired yet, don't hard-fail the whole app.
  if (!url || !anonKey) return response;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // getClaims() verifies locally (ES256 JWKS) and still refreshes an expired
  // token when needed — much faster than getUser() on every request.
  const { data: claims } = await supabase.auth.getClaims();
  const user = claims?.claims?.sub ? claims.claims : null;

  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  // View pass (Paul's private link): guests can look but not change anything.
  const guest = OPEN_VIEW && !user && hasViewPass(request.cookies.get(VIEW_COOKIE)?.value);
  if (guest && !isPublic) {
    const writes = request.method !== "GET" && request.method !== "HEAD";
    // Ask Pedro is the one POST a guest may make: it's read-only (see lib/server/pedro.ts).
    const askPedro = pathname === "/api/pedro" && request.method === "POST" && !request.headers.has("next-action");
    if ((writes && !askPedro) || request.headers.has("next-action")) {
      return new NextResponse("View only — sign in to make changes.", { status: 403 });
    }
    return response;
  }

  if (!user && !isPublic) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && pathname === "/login") {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
