// Next.js proxy: session refresh, dashboard protection, and auth-page redirects.
// Updated: 2026-12-07 - Find pages redirect stray query params away and rewrite real filters onto a cached path.

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { shouldRefreshAuthSession } from "@/lib/auth-proxy";
import { resolveFindPageCache } from "@/lib/find-page-cache";
import { indexNowKeyFileBody } from "@/lib/indexnow";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const indexNowKey = indexNowKeyFileBody(pathname);

  if (indexNowKey) {
    return new NextResponse(indexNowKey, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  const cacheAction =
    (request.method === "GET" || request.method === "HEAD") &&
    request.headers.get("x-find-filter-rewrite") !== "1"
      ? resolveFindPageCache(request.nextUrl)
      : { type: "none" as const, pathname: "", search: "" };

  if (cacheAction.type === "redirect") {
    const destination = request.nextUrl.clone();
    destination.pathname = cacheAction.pathname;
    destination.search = cacheAction.search ? `?${cacheAction.search}` : "";
    return NextResponse.redirect(destination, 308);
  }

  const continueRequest = () => {
    if (cacheAction.type !== "rewrite") {
      return NextResponse.next({
        request: { headers: request.headers },
      });
    }

    const destination = request.nextUrl.clone();
    destination.pathname = cacheAction.pathname;
    destination.search = "";
    const headers = new Headers(request.headers);
    headers.set("x-find-filter-rewrite", "1");
    return NextResponse.rewrite(destination, {
      request: { headers },
    });
  };

  if (!shouldRefreshAuthSession(pathname, request.cookies.getAll())) {
    if (cacheAction.type === "rewrite") return continueRequest();
    return NextResponse.next();
  }

  // Handle Supabase auth session refresh for dashboard, auth pages, and signed-in users.
  let response = continueRequest();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = continueRequest();
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Protect dashboard route - require authentication
  if (pathname.startsWith("/dashboard")) {
    if (!user) {
      const redirectUrl = new URL("/auth/signin", request.url);
      redirectUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(redirectUrl);
    }
  }

  // Redirect authenticated users away from auth pages
  if (pathname.startsWith("/auth/signin") || pathname.startsWith("/auth/signup")) {
    if (user) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
