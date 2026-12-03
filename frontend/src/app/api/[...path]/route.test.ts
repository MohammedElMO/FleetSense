import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET, POST } from "./route";

const ctx = (path: string[]) => ({ params: Promise.resolve({ path }) });

describe("proxy /api/[...path]", () => {
  beforeEach(() => {
    process.env.API_BASE_URL = "http://upstream:8000";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("forwards method, path, query and body to API_BASE_URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const req = new NextRequest("http://localhost:3000/api/ai/resale/predict?x=1", {
      method: "POST",
      body: JSON.stringify({ make: "Dacia" }),
      headers: { "content-type": "application/json" },
    });
    const res = await POST(req, ctx(["ai", "resale", "predict"]));

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://upstream:8000/api/ai/resale/predict?x=1");
    expect(init.method).toBe("POST");
    expect(JSON.parse(new TextDecoder().decode(init.body as ArrayBuffer))).toEqual({
      make: "Dacia",
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("passes upstream error statuses through", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: "model_not_loaded", message: "x" } }), {
          status: 503,
          headers: { "content-type": "application/json" },
        }),
      ),
    );
    const req = new NextRequest("http://localhost:3000/api/ai/resale/options");
    const res = await GET(req, ctx(["ai", "resale", "options"]));
    expect(res.status).toBe(503);
    expect((await res.json()).error.code).toBe("model_not_loaded");
  });

  it("returns 502 with the standard error format when upstream is down", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("connection refused")));
    const req = new NextRequest("http://localhost:3000/api/ai/health");
    const res = await GET(req, ctx(["ai", "health"]));
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.error.code).toBe("upstream_unreachable");
  });

  it("re-targets without code changes when API_BASE_URL changes", async () => {
    process.env.API_BASE_URL = "http://spring-boot:8080";
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("{}", { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    const req = new NextRequest("http://localhost:3000/api/ai/health");
    await GET(req, ctx(["ai", "health"]));
    expect(fetchMock.mock.calls[0][0]).toBe("http://spring-boot:8080/api/ai/health");
  });
});
