import { describe, expect, it, vi } from "vitest";

vi.mock("@/serverFunctions/billing", () => ({
  getBillingUsageEvents: vi.fn(),
}));
vi.mock("@/serverFunctions/projects", () => ({ getProjects: vi.fn() }));

import { getBillingProjectBreakdownRows } from "./BillingProjectBreakdown";

const names = new Map([
  ["p1", "Cliente A"],
  ["p2", "Cliente B"],
]);

describe("getBillingProjectBreakdownRows", () => {
  it("suma el uso por proyecto y ordena de mayor a menor", () => {
    const rows = getBillingProjectBreakdownRows(
      [
        { value: 250, properties: { projectId: "p1" } },
        { value: 750, properties: { projectId: "p2" } },
        { value: 250, properties: { projectId: "p1" } },
      ],
      names,
    );
    expect(rows).toEqual([
      { label: "Cliente B", usd: 0.75 },
      { label: "Cliente A", usd: 0.5 },
    ]);
  });

  it("agrupa los eventos sin proyecto", () => {
    const rows = getBillingProjectBreakdownRows(
      [
        { value: 200, properties: { creditFeature: "rank_tracking" } },
        { value: 100, properties: {} },
      ],
      names,
    );
    expect(rows).toEqual([{ label: "Sin proyecto", usd: 0.3 }]);
  });

  it("distingue un proyecto que ya no existe y acepta project_id", () => {
    const rows = getBillingProjectBreakdownRows(
      [
        { value: 400, properties: { project_id: "p9" } },
        { value: 100, properties: { projectId: "p1" } },
      ],
      names,
    );
    expect(rows).toEqual([
      { label: "Proyecto archivado o eliminado", usd: 0.4 },
      { label: "Cliente A", usd: 0.1 },
    ]);
  });
});
