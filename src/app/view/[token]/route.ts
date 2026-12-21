import { NextResponse } from "next/server";
import { VIEW_COOKIE, VIEW_COOKIE_MAX_AGE, isValidViewToken, viewPassValue } from "@/lib/open-view";

export const dynamic = "force-dynamic";

// Paul's private link: /view/<VIEW_TOKEN>. Right token -> view-pass cookie + home page.
// Wrong token -> login page (no hint that the link format exists).
export async function GET(request: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const base = new URL(request.url);
  if (!isValidViewToken(token)) {
    return NextResponse.redirect(new URL("/login", base), { headers: { "Referrer-Policy": "no-referrer" } });
  }
  const res = NextResponse.redirect(new URL("/", base), { headers: { "Referrer-Policy": "no-referrer" } });
  res.cookies.set(VIEW_COOKIE, viewPassValue(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: VIEW_COOKIE_MAX_AGE,
  });
  return res;
}
