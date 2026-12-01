import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: { project: { findUnique: vi.fn() }, point: { updateMany: vi.fn() } },
}));
vi.mock("@/lib/ai/match-points", () => ({ matchCoveredPoints: vi.fn() }));

import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";
import { matchCoveredPoints } from "@/lib/ai/match-points";
import { POST } from "./route";

const user = { id: "user_1" };
const projectId = "project_1";

function matchRequest(body: unknown) {
  return new Request("https://example.test", { method: "POST", body: JSON.stringify(body) });
}

function params() {
  return Promise.resolve({ id: projectId });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/projects/[id]/points/match", () => {
  it("rejects when signed out", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);

    const res = await POST(matchRequest({ transcript: "hello" }), { params: params() });

    expect(res.status).toBe(401);
  });

  it("404s for a project the caller does not own", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue({
      userId: "someone_else",
      points: [],
    } as never);

    const res = await POST(matchRequest({ transcript: "hello" }), { params: params() });

    expect(res.status).toBe(404);
  });

  it("skips the matcher call when every point is already covered", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue({
      userId: user.id,
      points: [{ id: "p1", text: "intro", covered: true }],
    } as never);

    const res = await POST(matchRequest({ transcript: "hello" }), { params: params() });
    const json = await res.json();

    expect(json.coveredPointIds).toEqual([]);
    expect(matchCoveredPoints).not.toHaveBeenCalled();
  });

  it("persists newly covered points returned by the matcher", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue({
      userId: user.id,
      points: [
        { id: "p1", text: "intro", covered: false },
        { id: "p2", text: "outro", covered: false },
      ],
    } as never);
    vi.mocked(matchCoveredPoints).mockResolvedValue(["p1"]);

    const res = await POST(matchRequest({ transcript: "I said the intro" }), {
      params: params(),
    });
    const json = await res.json();

    expect(json.coveredPointIds).toEqual(["p1"]);
    expect(prisma.point.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["p1"] }, projectId },
      data: { covered: true },
    });
  });

  it("does not touch the database when nothing new is covered", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue({
      userId: user.id,
      points: [{ id: "p1", text: "intro", covered: false }],
    } as never);
    vi.mocked(matchCoveredPoints).mockResolvedValue([]);

    await POST(matchRequest({ transcript: "unrelated chatter" }), { params: params() });

    expect(prisma.point.updateMany).not.toHaveBeenCalled();
  });

  it("returns 502 when the matcher call throws", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.project.findUnique).mockResolvedValue({
      userId: user.id,
      points: [{ id: "p1", text: "intro", covered: false }],
    } as never);
    vi.mocked(matchCoveredPoints).mockRejectedValue(new Error("gemini down"));

    const res = await POST(matchRequest({ transcript: "hello" }), { params: params() });

    expect(res.status).toBe(502);
  });
});
