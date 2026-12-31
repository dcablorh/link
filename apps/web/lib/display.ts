export function assetDetails(key: string): { code: string; identity: string } {
  if (key === "native") return { code: "XLM", identity: "XLM" };
  const parts = key.split(":");
  if (parts[0] === "credit" && parts[1]) return { code: parts[1], identity: parts.slice(1).join(":") };
  return { code: "", identity: key };
}

export function isReviewOnly(exception: object): boolean {
  return "reviewOnly" in exception && Boolean((exception as { reviewOnly?: boolean }).reviewOnly);
}

export function receiptTime(ms: string | number): string {
  return new Date(Number(ms)).toISOString();
}
