import { assertCan } from "@sottolink/domain";
import { getDb, resolveException } from "@sottolink/db";
import { authenticateRequest, errorResponse, handleError, json, readJson } from "@/lib/api";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    assertCan(ctx.actor, "exception:resolve");
    const { id } = await params;
    const body = (await readJson(req)) as { action?: string; note?: string };
    if (body.action !== "resolve" && body.action !== "dismiss") {
      return errorResponse("VALIDATION_ERROR", "Action must be resolve or dismiss", 400);
    }
    const note = (body.note ?? "").trim();
    if (note.length < 3) return errorResponse("VALIDATION_ERROR", "Add a short resolution note", 400);
    const result = await resolveException(await getDb(), ctx.actor, id, { action: body.action, note });
    return json(result);
  } catch (err) {
    return handleError(err);
  }
}
