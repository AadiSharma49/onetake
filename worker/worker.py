import json
import os
import time
import traceback

from dotenv import load_dotenv
from redis import Redis

from db import set_transcript_status
from jobs import transcribe_recording
from retry import decide_action

load_dotenv()

# Plain JSON-over-Redis-list, not RQ: the producer is the Next.js app (LPUSH
# a JSON string), and RQ's job format is Python-pickle-specific — it can't
# be enqueued from Node. BRPOP here pairs with LPUSH on the Next.js side,
# which makes this a FIFO queue (push left, pop right).
QUEUE_KEY = "queue:transcription"
DEAD_LETTER_KEY = "queue:transcription:dead-letter"

RETRY_DELAY_SECONDS = 5


def handle_failure(redis_conn: Redis, job: dict, attempt: int) -> None:
    """Re-enqueues the job for another attempt, or dead-letters it and marks
    the recording FAILED so it never sits stuck on PROCESSING.
    """
    error = traceback.format_exc()
    traceback.print_exc()

    if decide_action(attempt) == "retry":
        job["attempt"] = attempt + 1
        time.sleep(RETRY_DELAY_SECONDS)
        redis_conn.lpush(QUEUE_KEY, json.dumps(job))
    else:
        job["attempt"] = attempt
        job["error"] = error
        redis_conn.lpush(DEAD_LETTER_KEY, json.dumps(job))
        set_transcript_status(job["recordingId"], "FAILED")


def main() -> None:
    redis_conn = Redis.from_url(os.environ["REDIS_URL"])
    print(f"Worker listening on '{QUEUE_KEY}'...")
    while True:
        _, raw_job = redis_conn.brpop(QUEUE_KEY)
        job = json.loads(raw_job)
        attempt = job.get("attempt", 1)
        try:
            transcribe_recording(job["recordingId"])
        except Exception:
            handle_failure(redis_conn, job, attempt)


if __name__ == "__main__":
    main()
