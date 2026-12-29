import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: { project: { findUnique: vi.fn() } },
}));
vi.mock("@/lib/points/locate-point-segments-locally", () => ({
  locatePointSegmentsDetailed: vi.fn(),
  locatePointSegments: vi.fn(),
}));

import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";
import { locatePointSegmentsDetailed } from "@/lib/points/locate-point-segments-locally";
import { POST } from "./route";

const user = { id: "user_1" };
const projectId = "project_1";

function params() {
  return Promise.resolve({ id: projectId });
}

function postRequest(body?: unknown) {
  return new Request("https://example.test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

// 10 words, one every ~2s, so a 5s limit forces a real trim.
const words = Array.from({ length: 10 }, (_, i) => ({
  word: `word${i}`,
  start: i * 2,
  end: i * 2 + 1,
}));

function baseProject(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    userId: user.id,
    timeLimitSeconds: 5,
    points: [],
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

describe("POST /api/projects/[id]/renders/preview", () => {
  it("rejects when signed out", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    const res = await POST(postRequest(), { params: params() });
    expect(res.status).toBe(401);
  });

  it("404s for a project the caller does not own", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue(
      baseProject({ userId: "someone_else" }) as never
    );
    const res = await POST(postRequest(), { params: params() });
    expect(res.status).toBe(404);
  });

  it("never touches the database — read-only preview", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue(baseProject() as never);

    const res = await POST(postRequest(), { params: params() });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.timeLimitSeconds).toBe(5);
    expect(json.trimmedRanges.length).toBeGreaterThan(0);
    expect(json.report.secondsTrimmed).toBeGreaterThan(0);
  });

  it("protects a vetoed range so it no longer shows up as trimmed", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue(baseProject() as never);

    const first = await POST(postRequest(), { params: params() });
    const firstJson = await first.json();
    const toVeto = firstJson.trimmedRanges[0];

    const second = await POST(postRequest({ vetoedRanges: [toVeto] }), { params: params() });
    const secondJson = await second.json();

    expect(
      secondJson.trimmedRanges.some(
        (r: { start: number; end: number }) => r.start === toVeto.start && r.end === toVeto.end
      )
    ).toBe(false);
  });
});
