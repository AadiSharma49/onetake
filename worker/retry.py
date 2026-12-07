"""Pure retry/dead-letter decision for the transcription worker. Kept
dependency-free (no redis/dotenv) so it's trivial to unit test.
"""

from typing import Literal

MAX_ATTEMPTS = 3

Action = Literal["retry", "dead_letter"]


def decide_action(attempt: int, max_attempts: int = MAX_ATTEMPTS) -> Action:
    """attempt is the attempt number that just failed (1-indexed)."""
    return "retry" if attempt < max_attempts else "dead_letter"
