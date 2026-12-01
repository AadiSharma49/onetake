import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: { recording: { findUnique: vi.fn(), update: vi.fn() } },
}));
vi.mock("@/lib/queue/enqueue-transcription", () => ({ enqueueTranscription: vi.fn() }));

import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";
import { enqueueTranscription } from "@/lib/queue/enqueue-transcription";
import { PATCH } from "./route";

const user = { id: "user_1" };
const projectId = "project_1";
const recordingId = "recording_1";

function patchRequest(body: unknown) {
  return new Request("https://example.test", { method: "PATCH", body: JSON.stringify(body) });
}

function params() {
  return Promise.resolve({ id: projectId, recordingId });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("PATCH /api/projects/[id]/recordings/[recordingId]", () => {
  it("rejects when signed out", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);

    const res = await PATCH(patchRequest({ status: "READY" }), { params: params() });

    expect(res.status).toBe(401);
  });

  it("404s when the recording does not belong to the caller", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.recording.findUnique).mockResolvedValue({
      id: recordingId,
      projectId,
      kind: "MIC",
      project: { userId: "someone_else" },
    } as never);

    const res = await PATCH(patchRequest({ status: "READY" }), { params: params() });

    expect(res.status).toBe(404);
  });

  it("rejects an invalid status", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.recording.findUnique).mockResolvedValue({
      id: recordingId,
      projectId,
      kind: "MIC",
      project: { userId: user.id },
    } as never);

    const res = await PATCH(patchRequest({ status: "NOT_A_STATUS" }), { params: params() });

    expect(res.status).toBe(400);
  });

  it("enqueues transcription for a MIC track marked READY", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.recording.findUnique).mockResolvedValue({
      id: recordingId,
      projectId,
      kind: "MIC",
      project: { userId: user.id },
    } as never);
    vi.mocked(prisma.recording.update).mockResolvedValue({
      status: "READY",
      kind: "MIC",
    } as never);

    const res = await PATCH(patchRequest({ status: "READY", durationMs: 1000 }), {
      params: params(),
    });

    expect(res.status).toBe(200);
    expect(prisma.recording.update).toHaveBeenCalledWith({
      where: { id: recordingId },
      data: { transcriptStatus: "PENDING" },
    });
    expect(enqueueTranscription).toHaveBeenCalledWith(recordingId);
  });

  it("does not enqueue transcription for a non-MIC track", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.recording.findUnique).mockResolvedValue({
      id: recordingId,
      projectId,
      kind: "SCREEN",
      project: { userId: user.id },
    } as never);
    vi.mocked(prisma.recording.update).mockResolvedValue({
      status: "READY",
      kind: "SCREEN",
    } as never);

    const res = await PATCH(patchRequest({ status: "READY" }), { params: params() });

    expect(res.status).toBe(200);
    expect(enqueueTranscription).not.toHaveBeenCalled();
  });

  it("still returns success if enqueueing the transcription job fails", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.recording.findUnique).mockResolvedValue({
      id: recordingId,
      projectId,
      kind: "MIC",
      project: { userId: user.id },
    } as never);
    vi.mocked(prisma.recording.update).mockResolvedValue({
      status: "READY",
      kind: "MIC",
    } as never);
    vi.mocked(enqueueTranscription).mockRejectedValue(new Error("redis down"));

    const res = await PATCH(patchRequest({ status: "READY" }), { params: params() });

    expect(res.status).toBe(200);
  });
});
