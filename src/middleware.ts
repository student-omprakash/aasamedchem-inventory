import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";

export default auth((req: any) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;

  // Public paths - allow without auth
  const publicPaths = ["/login", "/register", "/api/auth"];
  if (publicPaths.some((p) => pathname.startsWith(p))) {
    // If already logged in, redirect to appropriate dashboard
    if (session && (pathname === "/login" || pathname === "/register")) {
      const role = session.user?.role as string;
      return NextResponse.redirect(
        new URL(role === "admin" ? "/admin/dashboard" : "/seller/dashboard", req.url)
      );
    }
    return NextResponse.next();
  }

  // Not authenticated → redirect to login
  if (!session) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = session.user?.role as string;

  // Admin trying to access seller routes
  if (pathname.startsWith("/seller") && role === "admin") {
    return NextResponse.redirect(new URL("/admin/dashboard", req.url));
  }

  // Seller trying to access admin routes
  if (pathname.startsWith("/admin") && role !== "admin") {
    return NextResponse.redirect(new URL("/seller/dashboard", req.url));
  }

  // Root redirect
  if (pathname === "/") {
    return NextResponse.redirect(
      new URL(role === "admin" ? "/admin/dashboard" : "/seller/dashboard", req.url)
    );
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.svg$).*)"],
};
