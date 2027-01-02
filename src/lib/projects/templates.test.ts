import { describe, expect, it } from "vitest";
import { PROJECT_TEMPLATES } from "./templates";

describe("PROJECT_TEMPLATES", () => {
  it("has a unique key per template", () => {
    const keys = PROJECT_TEMPLATES.map((t) => t.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("gives every template a title, a positive time limit, and at least one point", () => {
    for (const template of PROJECT_TEMPLATES) {
      expect(template.title.trim()).not.toBe("");
      expect(template.timeLimitMinutes).toBeGreaterThan(0);
      expect(template.points.length).toBeGreaterThan(0);
      expect(template.points.every((p) => p.trim() !== "")).toBe(true);
    }
  });
});
