export function getCsrfToken(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)sl_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]!) : "";
}

export class ApiError extends Error {
  code: string;
  status: number;
  details?: unknown;
  constructor(message: string, code: string, status: number, details?: unknown) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export async function apiSend<T = unknown>(
  url: string,
  method: "POST" | "PATCH" | "DELETE" | "PUT" = "POST",
  body?: unknown,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        "content-type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Network error. Check your connection and try again.", "NETWORK_ERROR", 0);
  }
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = data?.error;
    if (res.status === 401) {
      if (typeof window !== "undefined") window.location.href = "/login";
    }
    throw new ApiError(err?.message ?? `Request failed (${res.status})`, err?.code ?? "REQUEST_FAILED", res.status, err?.details);
  }
  return data as T;
}

export function formatGhs(minor: string, decimals = 2): string {
  const value = BigInt(minor || "0");
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const frac = (value % base).toString().padStart(decimals, "0");
  return `${whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${frac}`;
}

export function parseAmountToMinor(input: string, decimals = 2): string | null {
  const trimmed = input.trim();
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole, frac = ""] = trimmed.split(".");
  const padded = frac.padEnd(decimals, "0");
  return (BigInt(whole!) * 10n ** BigInt(decimals) + BigInt(padded || "0")).toString();
}

export function formatUsdc(minor: string, decimals = 7): string {
  const value = BigInt(minor || "0");
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const frac = (value % base).toString().padStart(decimals, "0").replace(/0+$/, "");
  return frac.length > 0 ? `${whole.toString()}.${frac.padEnd(2, "0").slice(0, Math.max(2, frac.length))}` : whole.toString();
}
