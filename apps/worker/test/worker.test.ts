import { describe, expect, it } from "vitest";
import { signWebhookBody, verifyWebhookSignature } from "@sottolink/db";

describe("worker webhook HMAC verification", () => {
  it("signs and verifies payloads within replay window", () => {
    const secret = "whsec_test_secret_123456";
    const ts = Math.floor(Date.now() / 1000);
    const body = JSON.stringify({ event: "invoice.paid", invoiceId: "inv_1" });
    const header = signWebhookBody(secret, ts, body);
    expect(verifyWebhookSignature(secret, header, body, ts * 1000)).toBe(true);
    expect(verifyWebhookSignature(secret, header, body + "tampered", ts * 1000)).toBe(false);
    expect(verifyWebhookSignature(secret, header, body, (ts + 600) * 1000)).toBe(false);
  });
});
