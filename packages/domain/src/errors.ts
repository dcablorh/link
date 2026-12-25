export type DomainErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_AMOUNT"
  | "INVALID_QUANTITY"
  | "INVALID_DISCOUNT"
  | "INVALID_TAX_RATE"
  | "INVALID_TRANSITION"
  | "QUOTE_EXPIRED"
  | "QUOTE_MISMATCH"
  | "OVER_REFUND"
  | "FORBIDDEN"
  | "ASSET_MISMATCH"
  | "NETWORK_MISMATCH"
  | "INVOICE_NOT_PAYABLE";

export class DomainError extends Error {
  readonly code: DomainErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: DomainErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.details = details;
  }
}

export function invariant(condition: unknown, code: DomainErrorCode, message: string): asserts condition {
  if (!condition) {
    throw new DomainError(code, message);
  }
}
