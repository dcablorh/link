import { getDb, revokeApiKey } from "@sottolink/db";
import { authenticateRequest, errorResponse, handleError, json } from "@/lib/api";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const { id } = await params;
    await revokeApiKey(await getDb(), ctx.actor, id);
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
