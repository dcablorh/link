import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { deleteSession, getDb } from "@sottolink/db";
import { SESSION_COOKIE, CSRF_COOKIE } from "@/lib/auth";
import { json } from "@/lib/api";

export async function POST(req: Request) {
  const jar = await cookies();
  const sessionToken = jar.get(SESSION_COOKIE)?.value;
  const csrfCookie = jar.get(CSRF_COOKIE)?.value;
  const csrfHeader = req.headers.get("x-csrf-token");
  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    return json({ error: { code: "FORBIDDEN", message: "Missing CSRF token" } }, 403);
  }
  if (sessionToken) {
    const db = await getDb();
    await deleteSession(db, sessionToken);
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  response.cookies.set(CSRF_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
