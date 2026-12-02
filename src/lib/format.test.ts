import { describe, expect, it } from "vitest";
import { days, parseAmount, rupees } from "./format";

describe("rupees", () => {
  it("groups digits the Indian way", () => {
    expect(rupees(100)).toBe("₹100");
    expect(rupees(1100)).toBe("₹1,100");
    expect(rupees(150000)).toBe("₹1,50,000");
    expect(rupees(2500.5)).toBe("₹2,500.50");
    expect(rupees(99.99)).toBe("₹99.99");
  });
});

describe("parseAmount", () => {
  it("accepts amounts as people type them", () => {
    expect(parseAmount("2500")).toBe(2500);
    expect(parseAmount("2,500")).toBe(2500);
    expect(parseAmount("₹ 2,500.50")).toBe(2500.5);
    expect(parseAmount("Rs. 2500")).toBe(2500);
    expect(parseAmount("INR 999")).toBe(999);
    expect(parseAmount("2500/-")).toBe(2500);
  });

  it("rejects anything that isn't a positive amount", () => {
    for (const bad of ["", "0", "-50", "two thousand", "12.345", "1e5"]) {
      expect(parseAmount(bad), bad).toBeNull();
    }
  });
});

describe("days", () => {
  it("pluralises", () => {
    expect(days(1)).toBe("1 day");
    expect(days(0)).toBe("0 days");
    expect(days(5)).toBe("5 days");
  });
});
