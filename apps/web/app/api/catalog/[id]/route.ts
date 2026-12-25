import { archiveProduct, getDb } from "@sottolink/db";
import { authenticateRequest, errorResponse, handleError, json } from "@/lib/api";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const { id } = await params;
    const product = await archiveProduct(await getDb(), ctx.actor, id);
    return json({ product: { id: product.id, active: product.active } });
  } catch (err) {
    return handleError(err);
  }
}
