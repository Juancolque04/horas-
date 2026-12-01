import { describe, expect, it } from "vitest";
import {
  calculateAmountCents,
  formatCurrencyARS,
  maskPesosInput,
  parsePesosInput,
} from "@/lib/money";

describe("calculateAmountCents", () => {
  it("210 minutos a $5000/h = $17500", () => {
    expect(calculateAmountCents(210, 500_000)).toBe(1_750_000);
  });

  it("240 minutos a $5000/h = $20000", () => {
    expect(calculateAmountCents(240, 500_000)).toBe(2_000_000);
  });

  it("1 minuto a $5000/h redondea half-up", () => {
    // 500000/60 = 8333.333... → 8333 cents = $83.33
    expect(calculateAmountCents(1, 500_000)).toBe(8333);
  });

  it("rechaza duración cero o negativa", () => {
    expect(() => calculateAmountCents(0, 500_000)).toThrow();
  });
});

describe("formatCurrencyARS", () => {
  it("formatea centavos a pesos ARS", () => {
    const formatted = formatCurrencyARS(1_750_000);
    expect(formatted).toContain("17");
    expect(formatted).toContain("500");
  });
});

describe("parsePesosInput / maskPesosInput", () => {
  it("parsea formato argentino", () => {
    expect(parsePesosInput("8.500,50")).toBe(8500.5);
    expect(parsePesosInput("8500")).toBe(8500);
    expect(parsePesosInput("$ 1.200")).toBe(1200);
  });

  it("enmascara mientras se escribe", () => {
    expect(maskPesosInput("8500")).toEqual({
      display: "8.500",
      pesos: 8500,
    });
    expect(maskPesosInput("8500,5")).toEqual({
      display: "8.500,5",
      pesos: 8500.5,
    });
  });
});
