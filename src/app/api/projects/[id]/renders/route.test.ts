import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: { project: { findUnique: vi.fn() }, render: { create: vi.fn() } },
}));
vi.mock("@/lib/points/locate-point-segments-locally", () => ({
  locatePointSegmentsDetailed: vi.fn(),
  locatePointSegments: vi.fn(),
}));
vi.mock("@/lib/queue/enqueue-render", () => ({ enqueueRender: vi.fn() }));

import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";
import { locatePointSegmentsDetailed } from "@/lib/points/locate-point-segments-locally";
import { enqueueRender } from "@/lib/queue/enqueue-render";
import { POST } from "./route";

const user = { id: "user_1" };
const projectId = "project_1";

function params() {
  return Promise.resolve({ id: projectId });
}

const words = [
  { word: "Hello", start: 0, end: 0.5 },
  { word: "world.", start: 0.6, end: 1.0 },
];

function baseProject(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    userId: user.id,
    timeLimitSeconds: 60,
    points: [{ id: "p1", text: "intro", covered: true }],
    recordings: [
      {
        id: "mic_1",
        kind: "MIC",
        status: "READY",
        transcriptStatus: "READY",
        transcriptJson: { words },
        createdAt: new Date(),
      },
      {
        id: "screen_1",
        kind: "SCREEN",
        status: "READY",
        transcriptStatus: "NONE",
        transcriptJson: null,
        createdAt: new Date(),
      },
    ],
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(locatePointSegmentsDetailed).mockReturnValue([]);
});

describe("POST /api/projects/[id]/renders", () => {
  it("rejects when signed out", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    const res = await POST(new Request("https://example.test", { method: "POST" }), { params: params() });
    expect(res.status).toBe(401);
  });

  it("404s for a project the caller does not own", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue(
      baseProject({ userId: "someone_else" }) as never
    );
    const res = await POST(new Request("https://example.test", { method: "POST" }), { params: params() });
    expect(res.status).toBe(404);
  });

  it("400s when the mic transcript isn't ready", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue(
      baseProject({
        recordings: [
          { id: "mic_1", kind: "MIC", status: "READY", transcriptStatus: "PENDING", transcriptJson: null, createdAt: new Date() },
        ],
      }) as never
    );
    const res = await POST(new Request("https://example.test", { method: "POST" }), { params: params() });
    expect(res.status).toBe(400);
  });

  it("400s when there's no screen or camera recording", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue(
      baseProject({
        recordings: [
          { id: "mic_1", kind: "MIC", status: "READY", transcriptStatus: "READY", transcriptJson: { words }, createdAt: new Date() },
        ],
      }) as never
    );
    const res = await POST(new Request("https://example.test", { method: "POST" }), { params: params() });
    expect(res.status).toBe(400);
  });

  it("creates a QUEUED render and enqueues the ffmpeg job", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue(baseProject() as never);
    vi.mocked(prisma.render.create).mockResolvedValue({ id: "render_1" } as never);

    const res = await POST(new Request("https://example.test", { method: "POST" }), { params: params() });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.renderId).toBe("render_1");
    expect(prisma.render.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ projectId, status: "QUEUED" }),
    });
    expect(enqueueRender).toHaveBeenCalledWith(
      expect.objectContaining({
        renderId: "render_1",
        projectId,
        micRecordingId: "mic_1",
        screenRecordingId: "screen_1",
        cameraRecordingId: null,
      })
    );
  });
});
