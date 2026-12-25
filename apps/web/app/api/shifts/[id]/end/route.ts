import { z } from "zod";
import { endShift, getDb, shiftTotals } from "@sottolink/db";
import { authenticateRequest, errorResponse, handleError, json, readJson } from "@/lib/api";

const endSchema = z.object({
  closingCountedMinor: z.string().regex(/^(0|[1-9][0-9]*)$/).optional().default("0"),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const parsed = endSchema.safeParse(await readJson(req));
    if (!parsed.success) return errorResponse("VALIDATION_ERROR", "Invalid closing count", 400);
    const { id } = await params;
    const db = await getDb();
    const shift = await endShift(db, ctx.actor, id, BigInt(parsed.data.closingCountedMinor));
    const totals = await shiftTotals(db, shift);
    return json({
      shift: {
        id: shift.id,
        status: shift.status,
        closedAt: shift.closedAt,
        confirmedMinor: totals.confirmedMinor.toString(),
        paymentsCount: totals.paymentsCount,
      },
    });
  } catch (err) {
    return handleError(err);
  }
}
