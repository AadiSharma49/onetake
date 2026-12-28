import { describe, expect, it } from "vitest";
import { matchCoveredPoints } from "./match-points-locally";

describe("matchCoveredPoints", () => {
  it("returns nothing for an empty transcript or no points", () => {
    expect(matchCoveredPoints("", [{ id: "p1", text: "intro" }])).toEqual([]);
    expect(matchCoveredPoints("hello world", [])).toEqual([]);
  });

  it("marks a point covered once most of its words appear in the transcript", () => {
    const result = matchCoveredPoints(
      "so first I want to introduce myself and the team",
      [{ id: "p1", text: "introduce myself and the team" }],
    );

    expect(result).toEqual(["p1"]);
  });

  it("does not mark a point covered on a weak partial overlap", () => {
    const result = matchCoveredPoints("let's talk about pricing today", [
      { id: "p1", text: "introduce myself and the team" },
    ]);

    expect(result).toEqual([]);
  });

  it("checks each point independently and only returns the covered ones", () => {
    const result = matchCoveredPoints("the problem is clear and the ask is simple", [
      { id: "p1", text: "the problem" },
      { id: "p2", text: "pricing details" },
      { id: "p3", text: "the ask" },
    ]);

    expect(result.sort()).toEqual(["p1", "p3"]);
  });

  it("is case and punctuation insensitive", () => {
    const result = matchCoveredPoints("USEEFFECT runs, after render!!!", [
      { id: "p1", text: "useEffect runs after render" },
    ]);

    expect(result).toEqual(["p1"]);
  });
});
