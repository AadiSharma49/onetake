import json
import os
import time
import traceback

from dotenv import load_dotenv
from redis import Redis

from db import set_render_status, set_transcript_status
from jobs import transcribe_recording
from render_job import render_project
from retry import decide_action

load_dotenv()

# Plain JSON-over-Redis-list, not RQ: the producer is the Next.js app (LPUSH
# a JSON string), and RQ's job format is Python-pickle-specific — it can't
# be enqueued from Node. BRPOP here pairs with LPUSH on the Next.js side,
# which makes this a FIFO queue (push left, pop right). One worker process
# services both queues — BRPOP accepts multiple keys and returns from
# whichever has data first.
TRANSCRIPTION_QUEUE_KEY = "queue:transcription"
RENDER_QUEUE_KEY = "queue:render"

RETRY_DELAY_SECONDS = 5

JOB_HANDLERS = {
    TRANSCRIPTION_QUEUE_KEY: lambda job: transcribe_recording(job["recordingId"]),
    RENDER_QUEUE_KEY: render_project,
}

DEAD_LETTER_KEYS = {
    TRANSCRIPTION_QUEUE_KEY: "queue:transcription:dead-letter",
    RENDER_QUEUE_KEY: "queue:render:dead-letter",
}


def _mark_failed(queue_key: str, job: dict) -> None:
    if queue_key == TRANSCRIPTION_QUEUE_KEY:
        set_transcript_status(job["recordingId"], "FAILED")
    elif queue_key == RENDER_QUEUE_KEY:
        set_render_status(job["renderId"], "FAILED")


def handle_failure(redis_conn: Redis, queue_key: str, job: dict, attempt: int) -> None:
    """Re-enqueues the job for another attempt, or dead-letters it and marks
    the Recording/Render FAILED so it never sits stuck on PROCESSING.
    """
    error = traceback.format_exc()
    traceback.print_exc()

    if decide_action(attempt) == "retry":
        job["attempt"] = attempt + 1
        time.sleep(RETRY_DELAY_SECONDS)
        redis_conn.lpush(queue_key, json.dumps(job))
    else:
        job["attempt"] = attempt
        job["error"] = error
        redis_conn.lpush(DEAD_LETTER_KEYS[queue_key], json.dumps(job))
        _mark_failed(queue_key, job)


def main() -> None:
    redis_conn = Redis.from_url(os.environ["REDIS_URL"])
    print(f"Worker listening on {list(JOB_HANDLERS)}...")
    while True:
        queue_key_raw, raw_job = redis_conn.brpop(list(JOB_HANDLERS))
        queue_key = queue_key_raw.decode() if isinstance(queue_key_raw, bytes) else queue_key_raw
        job = json.loads(raw_job)
        attempt = job.get("attempt", 1)
        try:
            JOB_HANDLERS[queue_key](job)
        except Exception:
            handle_failure(redis_conn, queue_key, job, attempt)


if __name__ == "__main__":
    main()
