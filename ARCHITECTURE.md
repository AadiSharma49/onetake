# OneTake — what it is, why it's built this way, and how it works

This is the deep-dive doc. If you just want to run the app, see `README.md`.
This explains the *why* behind every major decision, walks through every
flow end to end, and maps the file layout to what each piece actually does.

## 1. The problem

Lots of situations ask for a short video with a hard constraint: a job
application ("max 3 minutes"), a founder intro for investors ("60 seconds"),
a weekly team update, a course submission. Two things go wrong constantly:

1. **People do endless nervous retakes** trying to get one clean take that
   says everything required, in order, without rambling — because any
   mistake means starting over.
2. **Or they give up and submit something rambling and over the limit**,
   hoping nobody enforces it.

Both failure modes come from the same root cause: a single take has to be
*perfect*, because there's no system turning an imperfect take into a
correct one afterward.

**OneTake's bet:** don't make the recording perfect. Make the *editing*
automatic, so an imperfect, natural recording still produces a correct
output — one that covers every required point and fits the time limit,
every time.

## 2. Design philosophy

A few decisions follow directly from that bet, and explain a lot of the
codebase's shape:

- **The constraints (points + time limit) are input, not an afterthought.**
  They're set before recording starts (`Project.points`, `Project.timeLimitSeconds`),
  not inferred after the fact. Everything downstream — the live tracker, the
  missed-point rescue, the auto-fit algorithm — exists to *guarantee* those
  two inputs are satisfied in the output.
- **Recording should feel like talking, not performing.** You can ramble,
  pause, restart a sentence, go on a tangent — the system is built to absorb
  that, not to penalize it. This is why there's a live points tracker (so you
  *know* what's left without re-reading a checklist) and a teleprompter that
  only appears when you've actually stopped talking (so it never interrupts
  a flow that's working).
- **Fixing a mistake shouldn't mean restarting.** If you forgot a point, you
  record *just that part* as a new take and the system splices it into the
  right place and re-fits the whole thing to the limit again. This is the
  "missed point rescue" — the alternative every other tool forces is
  re-recording from scratch.
- **The heavy lifting (deciding what to cut) happens before the heavy
  compute (actually cutting video).** The cut-list — which seconds to keep —
  is a plain, fast, pure-function decision made in the Next.js app from a
  timestamped transcript. ffmpeg only executes a decision that's already
  made; it never has to understand content.

## 3. High-level architecture

```
Browser (record page)
  ├─ captures screen + camera + mic as 3 separate MediaRecorder streams
  ├─ uploads chunks to S3-compatible object storage as they're recorded
  ├─ sends short mic chunks to /api/transcribe (Groq Whisper) for a live,
  │  on-screen transcript — used for the points tracker + teleprompter only,
  │  thrown away afterward (not the transcript used for the final edit)
  └─ on "finish", asks the app to build a render job

Next.js app (Vercel)
  ├─ Clerk: auth
  ├─ Prisma -> Neon Postgres: Project / Point / Recording / Render rows
  ├─ Groq Whisper (server-side): live transcription chunks, and later the
  │  one full, word-timestamped transcript of the finished mic recording
  ├─ Gemini (server-side): matches live speech to points, finds where a
  │  covered point lives in the transcript, drafts a project from a prompt
  ├─ src/lib/render: pure functions that decide the cut list + build an SRT
  │  from the word-timestamped transcript — no ffmpeg here, just logic
  └─ Upstash Redis (REST client): LPUSH a job once the cut list is decided

Python worker (Vercel Daemon — always-on container, not a serverless function)
  ├─ redis-py (plain TCP client): BRPOP, blocking, off two lists
  │  (queue:transcription, queue:render)
  ├─ transcription job: downloads mic audio, calls Groq Whisper for the full
  │  word-timestamped transcript, saves it to the Recording row
  └─ render job: downloads screen/camera/mic tracks, runs ffmpeg to combine
     them (camera as a corner bubble) and trim to the decided keep-ranges,
     burns in the SRT, uploads the result, marks the Render row DONE
```

Why split a Next.js app and a separate Python worker at all? Vercel
Functions are built for short request/response work, not a process that
might run ffmpeg for tens of seconds and needs to hold a blocking queue
connection open indefinitely. The worker runs as a **Vercel Daemon** — a
long-lived container declared in `vercel.json`, no inbound traffic, restarts
on crash — so there's no second hosting account to manage.

### Why two different Redis connection shapes

Both sides talk to the same Upstash Redis database, but through different
client types, because they have different connection lifetimes:

- The **Next.js app** (`src/lib/queue/redis.ts`) uses `@upstash/redis`, a
  REST client — one HTTPS request per command. That's the right fit for a
  function that doesn't get to keep a socket open between invocations.
  Needs `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`.
- The **worker** (`worker/worker.py`) uses `redis-py`, a real persistent TCP
  client, because it's a long-running process that can just block forever
  on `BRPOP` waiting for a job. Needs `REDIS_URL`, a real `rediss://`
  connection string — a different shape of credential for the same database.

## 4. End-to-end flow: creating and recording a project

1. **`/projects/new`** (`src/app/(app)/projects/new/page.tsx` +
   `src/components/projects/new-project-form.tsx`) — set a title, time
   limit, points checklist, and optional script. The **"Draft with AI"**
   panel (`src/components/projects/ai-draft-assistant.tsx` →
   `/api/assistant/draft` → `src/lib/ai/draft-project.ts`) can generate a
   starting title/points/script from one sentence via Gemini, but it's just
   prefilling editable fields — nothing is locked in.
2. Submitting calls the `createProject` server action
   (`src/app/(app)/projects/new/actions.ts`), which writes `Project` +
   `Point` rows and redirects to `/projects/[id]/record`.
3. **`/projects/[id]/record`** (`src/components/recorder/recorder.tsx` +
   `src/lib/recorder/useRecorder.ts`) is where recording actually happens:
   - `src/lib/recorder/media.ts` acquires `getDisplayMedia` (screen),
     `getUserMedia` (camera), and a **separate** `getUserMedia` (mic) stream
     — the mic is deliberately its own stream, independent of whatever audio
     the screen/camera capture might include, so there's one clean audio
     source for transcription and the final mix.
   - Each stream is chunked via `MediaRecorder` and uploaded as it records
     (`src/lib/recorder/upload-queue.ts`), not all at once at the end — so a
     crash mid-recording doesn't lose everything.
   - `src/lib/recorder/useLiveTranscript.ts` + `src/lib/recorder/speech.ts`
     send 4-second mic chunks to `/api/transcribe` (Groq Whisper,
     server-side so the API key never reaches the browser) and accumulate a
     live transcript.
   - `src/lib/recorder/usePointsMatcher.ts` periodically sends that
     transcript to `/api/projects/[id]/points/match`
     (`src/lib/ai/match-points.ts`, Gemini) to check off points as they're
     actually said — paraphrase-tolerant, not keyword matching, since "the
     effect hook" should count for "useEffect".
   - `src/lib/teleprompter/useTeleprompter.ts` +
     `src/lib/teleprompter/match-script.ts` watch for a pause (no new
     transcript text for a beat) and, only then, show the next unspoken
     line of the optional script on screen — cued from live transcript
     progress, never baked into the recording itself.
4. **Missed a point?** Record a short new take covering just that point.
   The system locates where it fits and folds it into the edit instead of
   requiring a full re-record (see §6).
5. **Finish** triggers a render job (see §5).

## 5. End-to-end flow: turning a recording into a finished video

This is split deliberately into a **decision phase** (Next.js, pure logic,
fast) and an **execution phase** (Python worker, ffmpeg, slow):

1. The full mic recording is transcribed with word-level timestamps (Groq
   Whisper `verbose_json`, done once on the finished recording — separate
   from the live chunked transcript used during recording).
2. `src/lib/render/cut-list.ts` (`buildCutList`) decides what to keep:
   - First pass: strip filler words (`um`, `like`, `basically`, ...) and
     pauses longer than 1.5s. Always safe, always applied.
   - If that alone doesn't fit the time limit, it removes additional time by
     eating into the timeline **from the end backward**, but skips over any
     *protected* segment — a span of the transcript that covers a required
     point, located by `src/lib/ai/locate-point-segments.ts` (Gemini, asked
     for *word indices* into the transcript rather than timestamps, because
     an LLM reading text has no reliable sense of time but indices map
     exactly onto the word array Groq already timestamped).
   - The result is a list of keep-ranges and how many seconds were cut.
3. `src/lib/render/srt.ts` builds subtitles from the same word timestamps,
   shifted to match the kept ranges.
4. The app enqueues a render job (`src/lib/queue/enqueue-render.ts`) with the
   track IDs, keep-ranges, and SRT text — everything the worker needs,
   already decided.
5. **`worker/render_job.py`** does the mechanical part only: downloads the
   raw screen/camera/mic tracks, combines them with ffmpeg (screen or camera
   as the main video, camera overlaid as a corner bubble when both exist;
   the mic track is the *only* audio used, so there's no echo against
   whatever audio the screen/camera capture might also have), trims to the
   keep-ranges via an ffmpeg trim+concat filter graph
   (`worker/ffmpeg_filters.py`), burns in the SRT, uploads the output, and
   marks the `Render` row `DONE`.
6. **`/share/[renderId]`** and **`/share/[renderId]/scorecard`** are public,
   unauthenticated pages (deliberately — a video meant to be sent to an
   employer or investor has to be viewable without asking them to sign in)
   showing the finished video and which points it covers.

## 6. The "missed point rescue" — how a rescue clip gets spliced in

Covered by the same primitives as the main flow, not a special case: a
rescue clip is just another `Recording` row. `locate-point-segments.ts`
finds where the point is covered in *that* clip's transcript, and the
existing cut-list logic treats it as another protected segment to preserve
while re-fitting the combined timeline to the limit. Nothing about the
render pipeline needed to know "this is a rescue" — it's addressed by
making the primitives general enough that a special case didn't need one.

## 7. Why Gemini for some things and Groq for others

- **Groq (`whisper-large-v3-turbo`)** does every transcription — the live
  chunked transcript during recording, and the full word-timestamped
  transcript used for editing. Whisper is a transcription model; Groq just
  happens to serve it fast enough for the *live* use case to feel real-time.
- **Gemini (`gemini-flash-latest`, via `@google/genai`)** does everything
  that requires judgment about meaning: matching paraphrased speech to a
  point, finding which part of a transcript covers a point, drafting a
  project from a one-line description. All three calls use
  `responseSchema` (structured JSON output) rather than parsing free text —
  the model can't return something the caller can't handle.

Every Gemini call lives behind `getGeminiClient()`
(`src/lib/ai/gemini.ts`), which throws lazily (only when actually called,
not at import time) if `GEMINI_API_KEY` is missing — so routes that don't
need it still work without it configured.

## 8. Directory map

```
src/app/                    Next.js App Router routes
  (app)/dashboard/           project list (authenticated)
  (app)/projects/new/        create-project page + server action
  (app)/projects/[id]/record/ the recorder page
  share/[renderId]/          public, unauthenticated finished-video pages
  api/transcribe/             live mic-chunk transcription (Groq)
  api/assistant/draft/        AI project-draft endpoint (Gemini)
  api/projects/[id]/points/match/  live points-tracker endpoint (Gemini)
  api/projects/[id]/recordings/    chunk upload coordination
  api/projects/[id]/renders/       render job creation/status
  api/webhooks/clerk/         syncs Clerk users into the User table

src/components/
  recorder/                  the recording UI (screen/camera/mic capture,
                              live points tracker, teleprompter overlay)
  projects/                  new-project form + AI draft assistant
  marketing/                 landing page visuals (hero mockup, persona
                              stories, comparison table)
  theme/                     light/dark toggle

src/lib/
  recorder/                  capture, chunked upload, live transcript,
                              points matching — all client-side hooks
  teleprompter/               script-vs-transcript matching logic
  render/                    cut-list + SRT generation — pure functions,
                              the actual "auto-edit" algorithm
  ai/                        Gemini-backed judgment calls (match-points,
                              locate-point-segments, draft-project)
  queue/                     Upstash REST client + job enqueue helpers
  db/                        Prisma client
  auth/                      current-user helper (Clerk -> User row)

worker/                      separate Python process (own Dockerfile)
  worker.py                  BRPOP loop, retry/dead-letter handling
  jobs.py                    transcription job entrypoint
  render_job.py              render job entrypoint (ffmpeg)
  ffmpeg_filters.py          trim+concat filter graph construction
  storage.py / db.py         S3 + raw-SQL helpers (no Prisma in Python)
  retry.py                   retry-vs-dead-letter decision
  Dockerfile                 python:3.12-slim + ffmpeg, built by Vercel
                             and run as the `worker` Daemon (see vercel.json)

prisma/schema.prisma         User, Project, Point, Recording, Render
vercel.json                  declares the worker as a Vercel Daemon
.github/workflows/preflight.yml  blocks a PR if a dependency bump would
                                  actually break something in this codebase
```

## 9. What's actually novel here (vs. a generic screen/video recorder)

- **The time limit is enforced, not advisory.** Most tools let you record
  past a limit and leave trimming to you. OneTake's cut-list algorithm
  guarantees the output fits, automatically, while protecting the parts
  that must stay.
- **Points tracking has no equivalent elsewhere.** No other tool has a
  concept of "required talking points" at all, let alone a live tracker
  that updates from paraphrased speech.
- **Missed-point rescue instead of a full re-record.** Splicing a short
  follow-up clip into an already-fit edit, rather than starting over, is
  only possible because the constraints (points, limit) are structured
  inputs the system reasons about — not just raw footage.
- **The teleprompter only appears on a genuine pause.** It's cued by actual
  transcript progress against the script, not an always-on overlay — so it
  never fights a take that's going fine, and it's never in the recorded
  output.

## 10. Testing

Vitest, colocated `*.test.ts` files next to the code they test. The most
load-bearing tests are on the pure-function layers that have no external
dependency to mock: `src/lib/render/cut-list.test.ts`,
`src/lib/render/srt.test.ts`, `src/lib/teleprompter/match-script.test.ts`,
and the Python-side `worker/test_ffmpeg_filters.py` /
`worker/test_retry.py`. AI-backed functions
(`match-points`, `locate-point-segments`, `draft-project`) are tested by
mocking `getGeminiClient()` and asserting on how the *parsed* model output
is used — not by calling a real model in CI.

## 11. Deployment

- **App**: Vercel (`vercel.json` declares both the Next.js build and the
  worker Daemon in one project — no second hosting account).
- **Worker**: a Vercel Daemon (`daemons.worker` in `vercel.json`), built
  from `worker/Dockerfile`, always-on, restarted automatically on crash.
- **Database**: Neon Postgres, accessed via pooled (`DATABASE_URL`, the
  Next.js app) and unpooled (`DATABASE_URL_UNPOOLED`, the worker's
  long-lived raw-SQL connections) connection strings.
- **Object storage**: Neon Object Storage (S3-compatible), raw tracks and
  final renders.
- **Auth**: Clerk, synced into the local `User` table via a webhook
  (`/api/webhooks/clerk`) so the rest of the schema can foreign-key off a
  local id instead of calling Clerk on every query.
- **Queue**: Upstash Redis, REST client on the app side, real TCP client on
  the worker side (see §3).
- **CI**: `preflight` (a separate project,
  [github.com/AadiSharma49/preflight](https://github.com/AadiSharma49/preflight))
  runs on every PR that changes a dependency range, scanning actual usage
  against the actual changelog between versions and failing the check on a
  certain break — the same category of problem that broke the first
  production deploy here (an `@types/node` peer-dependency conflict that
  only showed up in Vercel's clean-install build, not local dev).
