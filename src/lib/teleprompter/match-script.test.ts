import { describe, expect, it } from "vitest";
import { matchScriptProgress } from "./match-script";

const SCRIPT = [
  "Welcome to my project walkthrough",
  "First I'll show you the login flow",
  "Then the dashboard and main features",
  "Finally a quick summary",
];

describe("matchScriptProgress", () => {
  it("stays put when nothing spoken matches upcoming lines", () => {
    const result = matchScriptProgress(SCRIPT, "um so anyway", -1);
    expect(result).toBe(-1);
  });

  it("advances to a line once most of its words were said", () => {
    const result = matchScriptProgress(SCRIPT, "welcome to my project walkthrough everyone", -1);
    expect(result).toBe(0);
  });

  it("only looks a limited distance ahead of the last known position", () => {
    // Says the words of line 3 only - too far past the lookahead window from -1 to register.
    const result = matchScriptProgress(SCRIPT, "finally a quick summary", -1);
    expect(result).toBe(-1);
  });

  it("advances multiple lines when the speaker skips ahead within the lookahead window", () => {
    const result = matchScriptProgress(
      SCRIPT,
      "first I'll show you the login flow then the dashboard and main features",
      -1
    );
    expect(result).toBe(2);
  });

  it("never regresses below the line already known to be covered", () => {
    const result = matchScriptProgress(SCRIPT, "um", 1);
    expect(result).toBe(1);
  });
});
