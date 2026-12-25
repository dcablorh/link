import { rejectRefund, getDb } from "@sottolink/db";
import { authenticateRequest, errorResponse, handleError, json } from "@/lib/api";
import { refundView } from "@/lib/view";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const { id } = await params;
    let note = "";
    try {
      const body = (await req.json()) as { note?: string };
      note = (body?.note ?? "").slice(0, 300);
    } catch {
      note = "";
    }
    const refund = await rejectRefund(await getDb(), ctx.actor, id, note);
    return json({ refund: refundView(refund) });
  } catch (err) {
    return handleError(err);
  }
}
