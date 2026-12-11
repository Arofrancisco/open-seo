import { describe, expect, it } from "vitest";
import {
  hasKeywordWildcard,
  keywordWildcardError,
  wildcardAnchor,
} from "./keyword-wildcard";

describe("keyword wildcard", () => {
  it("detecta el comodín", () => {
    expect(hasKeywordWildcard("mejor * para perros")).toBe(true);
    expect(hasKeywordWildcard("mejor collar para perros")).toBe(false);
  });

  it("usa como ancla el tramo literal más largo", () => {
    expect(wildcardAnchor("mejor * para perros")).toBe("para perros");
    expect(wildcardAnchor("*  collar   antipulgas *")).toBe("collar antipulgas");
  });

  it("rechaza un comodín sin otras palabras", () => {
    expect(keywordWildcardError("*", 2724)).toMatch(/al menos una palabra/);
  });

  it("no avisa si no hay comodín", () => {
    expect(keywordWildcardError("collar", 2724)).toBeNull();
  });
});
