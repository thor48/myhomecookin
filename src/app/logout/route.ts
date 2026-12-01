import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

// GET /logout — clears the session and shows the login page.
// Also used when Mealie reports the token has expired (?expired=1).
export function GET(request: NextRequest) {
  const login = request.nextUrl.searchParams.has("expired") ? "/login?expired=1" : "/login";
  // Relative Location: request.url carries the server's bind address
  // (HOSTNAME=0.0.0.0 in Docker), not the host the visitor used.
  const res = new NextResponse(null, { status: 307, headers: { Location: login } });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
