import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  authenticateApiKey,
  getDb,
  getSessionInfo,
  type ApiKeyActor,
} from "@sottolink/db";
import { DomainError, type Actor, type Capability } from "@sottolink/domain";
import { CSRF_COOKIE, SESSION_COOKIE } from "./auth";

export interface RequestActor {
  actor: Actor;
  via: "session" | "apiKey";
  scopes: Capability[] | null;
  keyId: string | null;
}

export function json<T>(data: T, status = 200, headers?: Record<string, string>): NextResponse {
  return NextResponse.json(data, { status, headers });
}

export function errorResponse(code: string, message: string, status: number, details?: unknown): NextResponse {
  return NextResponse.json({ error: { code, message, details } }, { status });
}

export function handleError(err: unknown): NextResponse {
  if (err instanceof DomainError) {
    const status =
      err.code === "FORBIDDEN"
        ? 403
        : err.code === "QUOTE_EXPIRED" || err.code === "INVALID_TRANSITION" || err.code === "OVER_REFUND"
          ? 409
          : err.code === "QUOTE_MISMATCH"
            ? 422
            : 400;
    return errorResponse(err.code, err.message, status, err.details);
  }
  if (err instanceof Error) {
    const status = (err as { status?: number }).status;
    if (status && status >= 400 && status < 500) {
      return errorResponse("BAD_REQUEST", err.message, status);
    }
    if (err.name === "ZodError") {
      return errorResponse("VALIDATION_ERROR", "Some fields are invalid", 400, err.message);
    }
  }
  console.error("[api] unhandled error", err instanceof Error ? err.message : err);
  return errorResponse("INTERNAL_ERROR", "Something went wrong. Please try again.", 500);
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return host === originHost;
  } catch {
    return false;
  }
}

/**
 * Authenticates a request either by session cookie (with CSRF check for mutations)
 * or by a scoped developer API key (Authorization: Bearer sk_test_...).
 */
export async function authenticateRequest(req: Request, options: { mutation?: boolean } = {}): Promise<RequestActor | null> {
  const authHeader = req.headers.get("authorization") ?? "";
  if (authHeader.startsWith("Bearer sk_test_")) {
    const db = await getDb();
    const keyActor = await authenticateApiKey(db, authHeader.slice("Bearer ".length).trim());
    if (!keyActor) return null;
    return {
      actor: {
        userId: keyActor.userId,
        merchantId: keyActor.merchantId,
        storeId: keyActor.storeId,
        role: keyActor.role,
      },
      via: "apiKey",
      scopes: keyActor.scopes,
      keyId: keyActor.keyId,
    };
  }

  const jar = await cookies();
  const sessionId = jar.get(SESSION_COOKIE)?.value;
  if (!sessionId) return null;
  if (options.mutation) {
    const csrfCookie = jar.get(CSRF_COOKIE)?.value;
    const csrfHeader = req.headers.get("x-csrf-token");
    if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader || !sameOrigin(req)) {
      throw new DomainError("FORBIDDEN", "Missing or invalid CSRF token");
    }
  }
  const db = await getDb();
  const session = await getSessionInfo(db, sessionId);
  if (!session) return null;
  return {
    actor: {
      userId: session.userId,
      merchantId: session.merchantId,
      storeId: session.storeId,
      role: session.role,
    },
    via: "session",
    scopes: null,
    keyId: null,
  };
}

export function assertApiScope(ctx: RequestActor, needed: Capability): void {
  if (ctx.via === "apiKey") {
    if (!ctx.scopes || !ctx.scopes.includes(needed)) {
      throw new DomainError("FORBIDDEN", `API key is missing the ${needed} scope`);
    }
  }
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new DomainError("VALIDATION_ERROR", "Request body must be valid JSON");
  }
}

/** Idempotency support for write endpoints: returns cached response if key was used. */
export async function getIdempotentResponse(
  merchantId: string,
  scope: string,
  key: string | null,
): Promise<unknown | null> {
  if (!key) return null;
  const db = await getDb();
  const res = await db.query(
    "select response from idempotency_keys where merchant_id=$1 and scope=$2 and idem_key=$3",
    [merchantId, scope, key],
  );
  const row = res.rows[0] as { response?: unknown } | undefined;
  if (!row) return null;
  return typeof row.response === "string" ? JSON.parse(row.response) : row.response;
}

export async function saveIdempotentResponse(
  merchantId: string,
  scope: string,
  key: string | null,
  response: unknown,
): Promise<void> {
  if (!key) return;
  const db = await getDb();
  await db.query(
    `insert into idempotency_keys (merchant_id, scope, idem_key, response) values ($1,$2,$3,$4)
     on conflict (merchant_id, scope, idem_key) do nothing`,
    [merchantId, scope, key, JSON.stringify(response)],
  );
}

export function idempotencyKey(req: Request): string | null {
  const key = req.headers.get("idempotency-key");
  if (!key) return null;
  return key.slice(0, 128);
}

export type { ApiKeyActor };
