import { z } from "zod";
import { createApiKey, getDb, listApiKeys } from "@sottolink/db";
import { authenticateRequest, errorResponse, handleError, json, readJson } from "@/lib/api";

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  scopes: z.array(z.enum(["invoice:read", "invoice:create", "payment:read", "report:read"])).min(1),
});

export async function GET(req: Request) {
  try {
    const ctx = await authenticateRequest(req);
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const keys = await listApiKeys(await getDb(), ctx.actor);
    return json({ keys });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) return errorResponse("VALIDATION_ERROR", "Check the API key fields", 400, parsed.error.flatten());
    const key = await createApiKey(await getDb(), ctx.actor, parsed.data);
    return json({ key }, 201);
  } catch (err) {
    return handleError(err);
  }
}
