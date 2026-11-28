import { NextResponse, type NextRequest } from "next/server";
import { LOCALES } from "./lib/i18n";
import { SESSION_COOKIE, verifySession } from "./lib/session";

function negotiate(req: NextRequest) {
  const cookie = req.cookies.get("locale")?.value;
  if (cookie && (LOCALES as readonly string[]).includes(cookie)) return cookie;
  const accept = req.headers.get("accept-language") ?? "";
  for (const part of accept.split(",")) {
    const code = part.split(";")[0].trim().slice(0, 2).toLowerCase();
    if ((LOCALES as readonly string[]).includes(code)) return code;
  }
  return null; // the [locale] layout falls back to the tenant's default
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (pathname.startsWith("/admin/login")) return NextResponse.next();
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (!token || !(await verifySession(token))) {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
    return NextResponse.next();
  }

  const first = pathname.split("/")[1];
  if ((LOCALES as readonly string[]).includes(first)) {
    const res = NextResponse.next();
    res.cookies.set("locale", first, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return res;
  }

  const url = req.nextUrl.clone();
  url.pathname = `/${negotiate(req) ?? "en"}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next|uploads|icon.svg|favicon.ico|sitemap.xml|robots.txt|manifest.webmanifest|.*\\..*).*)"],
};
