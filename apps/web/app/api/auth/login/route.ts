import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession, findUserByEmail, getDb, verifyPassword, audit } from "@sottolink/db";
import { newCsrfToken, cookieOptions, SESSION_COOKIE, CSRF_COOKIE, getSession } from "@/lib/auth";
import { json } from "@/lib/api";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: { code: "VALIDATION_ERROR", message: "Invalid request body" } }, 400);
  }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: { code: "VALIDATION_ERROR", message: "Enter a valid email and password" } }, 400);
  }
  const db = await getDb();
  const user = await findUserByEmail(db, parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    await new Promise((r) => setTimeout(r, 250));
    return json({ error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect" } }, 401);
  }
  const session = await createSession(db, user.id);
  const csrf = newCsrfToken();
  await audit(db, {
    actorUserId: user.id,
    action: "auth.login",
    entityType: "user",
    entityId: user.id,
    outcome: "success",
  });
  const response = NextResponse.json({ ok: true, redirect: "/dashboard" });
  response.cookies.set(SESSION_COOKIE, session.token, cookieOptions(60 * 60 * 12, true));
  response.cookies.set(CSRF_COOKIE, csrf, cookieOptions(60 * 60 * 12, false));
  return response;
}

export async function GET() {
  const session = await getSession();
  return json({ authenticated: Boolean(session), role: session?.role ?? null });
}
