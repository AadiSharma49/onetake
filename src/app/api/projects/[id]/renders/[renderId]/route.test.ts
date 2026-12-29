import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: { render: { findUnique: vi.fn() } },
}));
vi.mock("@/lib/storage/files", () => ({
  recordingsFiles: { url: vi.fn() },
}));

import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";
import { recordingsFiles } from "@/lib/storage/files";
import { GET } from "./route";

const user = { id: "user_1" };
const projectId = "project_1";
const renderId = "render_1";

function params() {
  return Promise.resolve({ id: projectId, renderId });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/projects/[id]/renders/[renderId]", () => {
  it("rejects when signed out", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    const res = await GET(new Request("https://example.test"), { params: params() });
    expect(res.status).toBe(401);
  });

  it("404s for a render that isn't the caller's", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.render.findUnique).mockResolvedValue({
      id: renderId,
      projectId,
      status: "QUEUED",
      outputUrl: null,
      srtUrl: null,
      project: { userId: "someone_else" },
    } as never);
    const res = await GET(new Request("https://example.test"), { params: params() });
    expect(res.status).toBe(404);
  });

  it("returns the raw status without signing URLs while still processing", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.render.findUnique).mockResolvedValue({
      id: renderId,
      projectId,
      status: "PROCESSING",
      outputUrl: null,
      srtUrl: null,
      project: { userId: user.id },
    } as never);

    const res = await GET(new Request("https://example.test"), { params: params() });
    const json = await res.json();

    expect(json).toEqual({ status: "PROCESSING", outputUrl: null, srtUrl: null, highlightUrl: null });
    expect(recordingsFiles.url).not.toHaveBeenCalled();
  });

  it("signs download URLs once the render is done", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(prisma.render.findUnique).mockResolvedValue({
      id: renderId,
      projectId,
      status: "DONE",
      outputUrl: "renders/project_1/render_1/output.mp4",
      srtUrl: "renders/project_1/render_1/output.srt",
      project: { userId: user.id },
    } as never);
    vi.mocked(recordingsFiles.url).mockImplementation(async (key) => `https://signed.test/${key}`);

    const res = await GET(new Request("https://example.test"), { params: params() });
    const json = await res.json();

    expect(json.status).toBe("DONE");
    expect(json.outputUrl).toBe("https://signed.test/renders/project_1/render_1/output.mp4");
    expect(json.srtUrl).toBe("https://signed.test/renders/project_1/render_1/output.srt");
  });
});
