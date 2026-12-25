import { z } from "zod";
import { isAccountAddress, isContractAddress, parseDestination } from "@sottolink/stellar";
import { getDb, updateStoreSettlement } from "@sottolink/db";
import { DomainError } from "@sottolink/domain";
import { authenticateRequest, errorResponse, handleError, json, readJson } from "@/lib/api";

const schema = z.object({
  settlementAddress: z.string().trim().min(3).max(128),
  contractId: z.string().trim().min(3).max(128).optional(),
});

export async function POST(req: Request) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    if (ctx.actor.role !== "owner") {
      return errorResponse("FORBIDDEN", "Only the owner can change settlement settings", 403);
    }
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) return errorResponse("VALIDATION_ERROR", "Check the address fields", 400, parsed.error.flatten());
    if (!isAccountAddress(parsed.data.settlementAddress) && !isContractAddress(parsed.data.settlementAddress)) {
      throw new DomainError("VALIDATION_ERROR", "Settlement address must be a valid G... account or C... contract");
    }
    if (parsed.data.contractId) {
      if (!isContractAddress(parsed.data.contractId)) {
        throw new DomainError("VALIDATION_ERROR", "Routing contract id must be a valid C... contract address");
      }
      parseDestination(parsed.data.contractId);
    }
    await updateStoreSettlement(await getDb(), ctx.actor, {
      settlementAddress: parsed.data.settlementAddress,
      contractId: parsed.data.contractId ?? null,
    });
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
