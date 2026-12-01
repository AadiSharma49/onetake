import { describe, expect, it, vi } from "vitest";
import { createChunkUploader } from "./upload-queue";
import type { SignedUpload } from "./types";

const putSigned: SignedUpload = { method: "PUT", url: "https://example.test/put" };

describe("createChunkUploader", () => {
  it("uploads a PUT chunk and does not retry on success", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    const uploadChunk = createChunkUploader({
      getUploadUrl: async () => putSigned,
    });
    await uploadChunk(0, new Blob(["data"]));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      putSigned.url,
      expect.objectContaining({ method: "PUT" })
    );
  });

  it("retries on failure and eventually succeeds", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("setTimeout", ((fn: () => void) => {
      fn();
      return 0 as unknown as ReturnType<typeof setTimeout>;
    }) as typeof setTimeout);

    const uploadChunk = createChunkUploader({
      getUploadUrl: async () => putSigned,
      maxRetries: 2,
    });
    await uploadChunk(0, new Blob(["data"]));

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws after exhausting maxRetries", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("setTimeout", ((fn: () => void) => {
      fn();
      return 0 as unknown as ReturnType<typeof setTimeout>;
    }) as typeof setTimeout);

    const uploadChunk = createChunkUploader({
      getUploadUrl: async () => putSigned,
      maxRetries: 2,
    });

    await expect(uploadChunk(0, new Blob(["data"]))).rejects.toThrow();
    // 1 initial attempt + 2 retries = 3 calls.
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("builds multipart form data for a POST-style signed upload", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    const uploadChunk = createChunkUploader({
      getUploadUrl: async () => ({
        method: "POST",
        url: "https://example.test/post",
        fields: { key: "chunks/00000.part", policy: "abc" },
      }),
    });
    await uploadChunk(0, new Blob(["data"]));

    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("POST");
    expect(init.body).toBeInstanceOf(FormData);
    expect(init.body.get("key")).toBe("chunks/00000.part");
    expect(init.body.get("file")).toBeInstanceOf(Blob);
  });

  it("requests a fresh signed URL on every attempt", async () => {
    const getUploadUrl = vi.fn().mockResolvedValue(putSigned);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("setTimeout", ((fn: () => void) => {
      fn();
      return 0 as unknown as ReturnType<typeof setTimeout>;
    }) as typeof setTimeout);

    const uploadChunk = createChunkUploader({ getUploadUrl, maxRetries: 2 });
    await uploadChunk(3, new Blob(["data"]));

    expect(getUploadUrl).toHaveBeenCalledTimes(2);
    expect(getUploadUrl).toHaveBeenCalledWith(3);
  });
});
