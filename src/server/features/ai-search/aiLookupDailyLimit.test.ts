import { describe, expect, it, vi } from "vitest";

const { kvMock, runtimeEnvMock } = vi.hoisted(() => ({
  kvMock: { get: vi.fn(), put: vi.fn() },
  runtimeEnvMock: {
    isHostedServerAuthMode: vi.fn(),
    getOptionalEnvValue: vi.fn(),
  },
}));

vi.mock("cloudflare:workers", () => ({ env: { KV: kvMock } }));
vi.mock("@/server/lib/runtime-env", () => runtimeEnvMock);

import {
  consumeAiLookupBudget,
  DEFAULT_AI_LOOKUPS_PER_DAY,
} from "./aiLookupDailyLimit";

describe("consumeAiLookupBudget", () => {
  it("counts a lookup against the organization's day", async () => {
    runtimeEnvMock.isHostedServerAuthMode.mockResolvedValue(true);
    runtimeEnvMock.getOptionalEnvValue.mockResolvedValue(undefined);
    kvMock.get.mockResolvedValue("2");

    await consumeAiLookupBudget("org_1");

    expect(kvMock.put).toHaveBeenCalledWith(
      expect.stringMatching(/^ai-lookups:org_1:\d{4}-\d{2}-\d{2}$/),
      "3",
      expect.objectContaining({ expirationTtl: expect.any(Number) }),
    );
  });

  it("refuses once the default daily limit is reached", async () => {
    runtimeEnvMock.isHostedServerAuthMode.mockResolvedValue(true);
    runtimeEnvMock.getOptionalEnvValue.mockResolvedValue(undefined);
    kvMock.get.mockResolvedValue(String(DEFAULT_AI_LOOKUPS_PER_DAY));

    await expect(consumeAiLookupBudget("org_1")).rejects.toMatchObject({
      code: "AI_LOOKUP_DAILY_LIMIT",
    });
    expect(kvMock.put).not.toHaveBeenCalled();
  });

  it("takes the limit from AI_LOOKUPS_PER_DAY, ignoring invalid values", async () => {
    runtimeEnvMock.isHostedServerAuthMode.mockResolvedValue(true);
    kvMock.get.mockResolvedValue("5");

    runtimeEnvMock.getOptionalEnvValue.mockResolvedValue("8");
    await expect(consumeAiLookupBudget("org_1")).resolves.toBeUndefined();

    runtimeEnvMock.getOptionalEnvValue.mockResolvedValue("abc");
    await expect(consumeAiLookupBudget("org_1")).rejects.toMatchObject({
      code: "AI_LOOKUP_DAILY_LIMIT",
    });
  });

  it("does nothing outside hosted mode (self-hosters pay DataForSEO directly)", async () => {
    runtimeEnvMock.isHostedServerAuthMode.mockResolvedValue(false);

    await consumeAiLookupBudget("org_1");

    expect(kvMock.get).not.toHaveBeenCalled();
    expect(kvMock.put).not.toHaveBeenCalled();
  });
});
