const COVERAGE_THRESHOLD = 0.5;
const LOOKAHEAD = 2;

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter(Boolean)
  );
}

// Given everything spoken so far and the furthest script line already known
// to be covered (fromIndex, -1 if none yet), looks a little further ahead to
// find the furthest line whose words mostly showed up in what was said. The
// lookahead lets a speaker skip ahead or paraphrase without the match
// getting stuck re-checking a line they've already moved past.
export function matchScriptProgress(
  scriptLines: string[],
  spokenText: string,
  fromIndex: number
): number {
  const spokenTokens = tokenize(spokenText);
  let furthest = fromIndex;

  const end = Math.min(fromIndex + 1 + LOOKAHEAD, scriptLines.length - 1);
  for (let i = fromIndex + 1; i <= end; i++) {
    const lineTokens = tokenize(scriptLines[i]);
    if (lineTokens.size === 0) continue;

    let hits = 0;
    for (const token of lineTokens) {
      if (spokenTokens.has(token)) hits++;
    }

    if (hits / lineTokens.size >= COVERAGE_THRESHOLD) {
      furthest = i;
    }
  }

  return furthest;
}
