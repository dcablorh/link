import { assertCan, createProductSchema } from "@sottolink/domain";
import { createProduct, getDb, listProducts } from "@sottolink/db";
import { authenticateRequest, errorResponse, handleError, json, readJson } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const ctx = await authenticateRequest(req);
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const rows = await listProducts(await getDb(), ctx.actor, true);
    return json({
      products: rows.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        priceMinor: p.priceMinor.toString(),
        active: p.active,
      })),
    });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await authenticateRequest(req, { mutation: true });
    if (!ctx) return errorResponse("UNAUTHENTICATED", "Sign in to continue", 401);
    const parsed = createProductSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", "Check the product fields", 400, parsed.error.flatten());
    }
    assertCan(ctx.actor, "catalog:manage", parsed.data.storeId);
    const product = await createProduct(await getDb(), ctx.actor, {
      name: parsed.data.name,
      priceMinor: BigInt(parsed.data.priceMinor),
      sku: parsed.data.sku ?? null,
    });
    return json(
      {
        product: {
          id: product.id,
          name: product.name,
          sku: product.sku,
          priceMinor: product.priceMinor.toString(),
          active: product.active,
        },
      },
      201,
    );
  } catch (err) {
    return handleError(err);
  }
}
