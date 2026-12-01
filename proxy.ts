import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminArea = pathname.startsWith("/admin");
  const isDashboardArea = pathname.startsWith("/dashboard");

  if (!isAdminArea && !isDashboardArea) return NextResponse.next();

  const token = await getToken({
    req: request,
    secret,
    secureCookie:
      request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https",
  });

  if (!token) {
    const loginUrl = new URL("/login", request.nextUrl);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // A suspended account loses access on its next request, not just at the next login.
  if (token.isSuspended === true) {
    const blocked = new URL("/login", request.nextUrl);
    blocked.searchParams.set("error", "suspended");
    return NextResponse.redirect(blocked);
  }

  if (isAdminArea && token.isAdmin !== true) {
    return NextResponse.redirect(new URL("/dashboard", request.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
