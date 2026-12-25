import { createQuoteForInvoice, getDb } from "@sottolink/db";
import { DomainError } from "@sottolink/domain";
import { errorResponse, handleError, json } from "@/lib/api";
import { quoteView } from "@/lib/view";

const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 30) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    if (rateLimited(ip)) return errorResponse("RATE_LIMITED", "Too many requests. Please wait a moment.", 429);
    const { token } = await params;
    let consentToRefresh = false;
    try {
      const body = (await req.json()) as { consentToRefresh?: boolean };
      consentToRefresh = Boolean(body?.consentToRefresh);
    } catch {
      consentToRefresh = false;
    }
    const db = await getDb();
    const result = await createQuoteForInvoice(db, { publicToken: token, consentToRefresh });
    return json({
      quote: quoteView(result.quote),
      reused: result.reused,
    });
  } catch (err) {
    if (err instanceof DomainError && err.code === "QUOTE_EXPIRED") {
      return json({ error: { code: err.code, message: err.message, details: err.details } }, 409);
    }
    return handleError(err);
  }
}
