import { describe, expect, it } from "vitest";
import { cpcHelpText, formatCpc } from "./money";

describe("formatCpc", () => {
  it("convierte a euros con coma decimal", () => {
    expect(formatCpc(2, 0.85)).toBe("1,70 €");
    expect(formatCpc(1.234, 0.9)).toBe("1,11 €");
  });

  it("sin tipo de cambio muestra dólares", () => {
    expect(formatCpc(1.5, null)).toBe("$1.50");
  });

  it("sin dato muestra un guion", () => {
    expect(formatCpc(null, 0.85)).toBe("-");
    expect(formatCpc(undefined, null)).toBe("-");
  });

  it("la ayuda nombra la moneda mostrada", () => {
    expect(cpcHelpText(0.85)).toMatch(/euros/);
    expect(cpcHelpText(null)).toMatch(/USD/);
  });
});
