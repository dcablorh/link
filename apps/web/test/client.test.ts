import { describe, expect, it } from "vitest";
import { formatGhs, formatUsdc, parseAmountToMinor } from "../lib/client";

describe("web client money helpers", () => {
  it("formats GHS minor units accurately", () => {
    expect(formatGhs("0")).toBe("0.00");
    expect(formatGhs("12550")).toBe("125.50");
    expect(formatGhs("1000000")).toBe("10,000.00");
  });

  it("parses decimal inputs to integer minor units without floats", () => {
    expect(parseAmountToMinor("45")).toBe("4500");
    expect(parseAmountToMinor("45.5")).toBe("4550");
    expect(parseAmountToMinor("45.05")).toBe("4505");
    expect(parseAmountToMinor("invalid")).toBeNull();
    expect(parseAmountToMinor("-10")).toBeNull();
  });

  it("formats 7-decimal Stellar asset minor units", () => {
    expect(formatUsdc("100000000")).toBe("10");
    expect(formatUsdc("85000000")).toBe("8.50");
    expect(formatUsdc("12345678")).toBe("1.2345678");
  });
});
