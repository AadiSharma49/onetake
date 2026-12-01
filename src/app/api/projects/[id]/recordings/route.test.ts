import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: { project: { findUnique: vi.fn() }, recording: { create: vi.fn() } },
}));

import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";
import { POST } from "./route";

const user = { id: "user_1" };
const projectId = "project_1";

function createRequest(body: unknown) {
  return new Request("https://example.test", { method: "POST", body: JSON.stringify(body) });
}

function params() {
  return Promise.resolve({ id: projectId });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/projects/[id]/recordings", () => {
  it("rejects when signed out", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);

    const res = await POST(createRequest({ kind: "MIC", mimeType: "audio/webm", startOffsetMs: 0 }), {
      params: params(),
    });

    expect(res.status).toBe(401);
  });

  it("404s for a project the caller does not own", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue({ userId: "someone_else" } as never);

    const res = await POST(createRequest({ kind: "MIC", mimeType: "audio/webm", startOffsetMs: 0 }), {
      params: params(),
    });

    expect(res.status).toBe(404);
  });

  it.each([
    { kind: "NOT_A_KIND", mimeType: "audio/webm", startOffsetMs: 0 },
    { kind: "MIC", mimeType: 123, startOffsetMs: 0 },
    { kind: "MIC", mimeType: "audio/webm", startOffsetMs: "0" },
  ])("rejects an invalid body %o", async (body) => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue({ userId: user.id } as never);

    const res = await POST(createRequest(body), { params: params() });

    expect(res.status).toBe(400);
  });

  it("creates a recording row scoped under the project and recording id", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue({ userId: user.id } as never);
    vi.mocked(prisma.recording.create).mockImplementation(
      ({ data }) => Promise.resolve(data) as never
    );

    const res = await POST(createRequest({ kind: "MIC", mimeType: "audio/webm", startOffsetMs: 0 }), {
      params: params(),
    });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.storageKeyPrefix).toBe(`recordings/${projectId}/${json.recordingId}/`);
  });
});
