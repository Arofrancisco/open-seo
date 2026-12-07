import { describe, expect, it } from "vitest";
import { getAgentSetupPrompt } from "./agentSetupPrompt";

describe("agent setup prompt", () => {
  it("copies the installer body without its internal skill metadata", () => {
    const prompt = getAgentSetupPrompt("https://seo.planetaprime.com");
    expect(prompt).toContain("Identify this agent and its version");
    expect(prompt.startsWith("---")).toBe(false);
    expect(prompt).not.toContain("name: setup-openseo");
    expect(prompt).toContain("whoami and list_projects");
  });

  it("points the agent at this instance, named seo-planetaprime, and never at openseo.so", () => {
    const prompt = getAgentSetupPrompt("https://seo.planetaprime.com");
    expect(prompt).toContain("https://seo.planetaprime.com/mcp");
    expect(prompt).toContain("named exactly `seo-planetaprime`");
    expect(prompt).toContain("https://seo.planetaprime.com/settings");
    expect(prompt).not.toContain("openseo.so");
  });
});
