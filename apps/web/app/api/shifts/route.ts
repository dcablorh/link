import { startShiftSchema } from "@sottolink/domain";
import { getDb, getOpenShift, shiftTotals, startShift } from "@sottolink/db";
import { authenticateRequest, errorResponse, handleError, json, readJson } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const ctx = await authenticateRequest(req);
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const db = await getDb();
    const shift = await getOpenShift(db, ctx.actor);
    if (!shift) return json({ shift: null });
    const totals = await shiftTotals(db, shift);
    return json({
      shift: {
        id: shift.id,
        status: shift.status,
        openedAt: shift.openedAt,
        confirmedMinor: totals.confirmedMinor.toString(),
        paymentsCount: totals.paymentsCount,
      },
    });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const parsed = startShiftSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", "Check the shift fields", 400, parsed.error.flatten());
    }
    const shift = await startShift(await getDb(), ctx.actor, BigInt(parsed.data.openingFloatMinor));
    return json({ shift: { id: shift.id, status: shift.status, openedAt: shift.openedAt } }, 201);
  } catch (err) {
    return handleError(err);
  }
}
