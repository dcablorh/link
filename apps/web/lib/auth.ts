import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { getDb, getSessionInfo, type SessionInfo } from "@sottolink/db";
import type { Actor } from "@sottolink/domain";

export const SESSION_COOKIE = "sl_session";
export const CSRF_COOKIE = "sl_csrf";

export async function getSession(): Promise<SessionInfo | null> {
  const jar = await cookies();
  const value = jar.get(SESSION_COOKIE)?.value;
  if (!value) return null;
  const db = await getDb();
  return getSessionInfo(db, value);
}

export async function requireSession(): Promise<SessionInfo> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export function sessionActor(session: SessionInfo): Actor {
  return {
    userId: session.userId,
    merchantId: session.merchantId,
    storeId: session.storeId,
    role: session.role,
  };
}

export function newCsrfToken(): string {
  return randomBytes(24).toString("base64url");
}

export function cookieOptions(maxAgeSeconds: number, httpOnly: boolean) {
  return {
    httpOnly,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

/** A storage namespace, not a session identifier or bearer credential. */
export async function localWorkScope(session: SessionInfo): Promise<string> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  return createHash("sha256").update(JSON.stringify(["sottolink-work-v1", token, session.userId, session.merchantId, session.storeId, session.role])).digest("hex");
}
