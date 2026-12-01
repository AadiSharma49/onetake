"""Transcript cleanup: the step between "raw transcript" and "pick segments
against the points and limit." Operates on Groq's word-timestamped output
— each word as {"word": str, "start": float, "end": float}.

Covers fillers and pauses, which are well-defined (match a word list; measure
a gap). Retake detection (the user restarting a sentence) is NOT implemented
here — reliably telling "I restarted that sentence" apart from normal
repeated phrasing needs real transcripts to tune against, and none exist yet
(the pipeline hasn't processed a real recording). Shipping a guessed
heuristic that looks done but hasn't been validated would be worse than
leaving this as an explicit gap.
"""

from dataclasses import dataclass

FILLER_WORDS = {
    "um", "umm", "uh", "uhh", "uhm", "er", "erm", "hmm",
    "like", "basically", "literally", "actually",
}

DEFAULT_PAUSE_THRESHOLD_SECONDS = 1.5


@dataclass
class FillerWord:
    word: str
    start: float
    end: float


@dataclass
class Pause:
    start: float  # end of the word before the gap
    end: float  # start of the word after the gap
    duration: float


def find_fillers(words: list[dict]) -> list[FillerWord]:
    fillers = []
    for raw in words:
        normalized = raw["word"].strip().lower().strip(".,!?")
        if normalized in FILLER_WORDS:
            fillers.append(FillerWord(word=raw["word"], start=raw["start"], end=raw["end"]))
    return fillers


def find_pauses(
    words: list[dict], threshold_seconds: float = DEFAULT_PAUSE_THRESHOLD_SECONDS
) -> list[Pause]:
    pauses = []
    for previous, current in zip(words, words[1:]):
        gap = current["start"] - previous["end"]
        if gap > threshold_seconds:
            pauses.append(Pause(start=previous["end"], end=current["start"], duration=gap))
    return pauses
