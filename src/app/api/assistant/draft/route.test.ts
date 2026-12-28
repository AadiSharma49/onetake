import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/ai/draft-project", () => ({ draftProject: vi.fn() }));

import { getCurrentUser } from "@/lib/auth/current-user";
import { draftProject } from "@/lib/ai/draft-project";
import { POST } from "./route";

const user = { id: "user_1" };

function draftRequest(body: unknown) {
  return new Request("https://example.test", { method: "POST", body: JSON.stringify(body) });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/assistant/draft", () => {
  it("rejects when signed out", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);

    const res = await POST(draftRequest({ prompt: "a founder intro" }));

    expect(res.status).toBe(401);
    expect(draftProject).not.toHaveBeenCalled();
  });

  it("returns the draft on success", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(draftProject).mockResolvedValue({
      title: "Founder intro",
      timeLimitMinutes: 1,
      points: ["Who we are"],
      script: "Hi.",
    });

    const res = await POST(draftRequest({ prompt: "a founder intro" }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.title).toBe("Founder intro");
    expect(draftProject).toHaveBeenCalledWith("a founder intro");
  });

  it("returns 502 with the error message when drafting fails", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    vi.mocked(draftProject).mockRejectedValue(new Error("Describe the video first."));

    const res = await POST(draftRequest({ prompt: "" }));
    const json = await res.json();

    expect(res.status).toBe(502);
    expect(json.error).toBe("Describe the video first.");
  });
});
