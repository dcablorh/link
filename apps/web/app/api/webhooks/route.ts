import { assertCan, createWebhookSchema } from "@sottolink/domain";
import { createWebhookEndpoint, getDb, listWebhookEndpoints } from "@sottolink/db";
import { authenticateRequest, errorResponse, handleError, json, readJson } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const ctx = await authenticateRequest(req);
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const endpoints = await listWebhookEndpoints(await getDb(), ctx.actor);
    return json({ endpoints });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const parsed = createWebhookSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", "Check the webhook fields", 400, parsed.error.flatten());
    }
    assertCan(ctx.actor, "developer:manage", parsed.data.storeId);
    const endpoint = await createWebhookEndpoint(await getDb(), ctx.actor, {
      url: parsed.data.url,
      description: parsed.data.description,
    });
    // The signing secret is returned once and never shown again.
    return json({ endpoint }, 201);
  } catch (err) {
    return handleError(err);
  }
}
