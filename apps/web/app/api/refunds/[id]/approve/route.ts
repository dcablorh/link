import { assertCan } from "@sottolink/domain";
import { approveRefund, getDb } from "@sottolink/db";
import { authenticateRequest, errorResponse, handleError, json } from "@/lib/api";
import { refundView } from "@/lib/view";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertCan(ctx.actor, "refund:approve");
    const { id } = await params;
    const refund = await approveRefund(await getDb(), ctx.actor, id);
    return json({ refund: refundView(refund) });
  } catch (err) {
    return handleError(err);
  }
}
