// Shared normalization for every own-built (non-AI) text-matching algorithm
// in this app - the teleprompter's script matcher, the live points matcher,
// and the render-time point-segment locator all tokenize the same way so
// their behavior stays predictable and easy to reason about together.
export function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter(Boolean),
  );
}

export function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/[^a-z0-9]/g, "");
}
