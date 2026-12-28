# OneTake

Record a video against a checklist of points and a hard time limit.
OneTake tracks what you've said while you record, patches anything you
missed without a full re-record, and automatically fits the result to the
limit — so an imperfect, natural take still produces a correct, on-time
video.

For the full architecture, why it's built this way, and how every piece
works end to end, see `ARCHITECTURE.md` (kept local, not committed to this
repo).

## Running it locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You'll need a
`.env.local` with Clerk, Neon Postgres, Neon Object Storage, Groq, Gemini,
and Upstash Redis credentials — see `.env.local`'s existing keys and
`worker/.env.example` for the worker's side.

The render/transcription worker (`worker/`) is a separate Python process —
see `worker/README`-equivalent notes in `ARCHITECTURE.md` §11 for how it's
deployed, or run it locally with `python worker.py` against the same Redis
and database.

## Tests

```bash
npm run test       # Vitest, Next.js app
cd worker && pytest  # Python worker
```
