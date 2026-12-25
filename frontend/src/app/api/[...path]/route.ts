import { NextRequest, NextResponse } from "next/server";

/**
 * Runtime proxy: the browser never calls the Python API directly.
 *
 * Every /api/* call is forwarded to process.env.API_BASE_URL, read AT REQUEST
 * TIME (no rebuild to re-target). Today that is the Python API
 * (http://localhost:8000); later Spring Boot (http://localhost:8080) — a
 * one-line env change. This is also the single place to add auth headers later.
 */

export const dynamic = "force-dynamic";

const HOP_BY_HOP = new Set(["host", "connection", "content-length", "transfer-encoding"]);

async function proxy(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const base = process.env.API_BASE_URL;
  if (!base) {
    return NextResponse.json(
      { error: { code: "proxy_misconfigured", message: "API_BASE_URL is not set" } },
      { status: 500 },
    );
  }

  const url = `${base.replace(/\/$/, "")}/api/${path.join("/")}${req.nextUrl.search}`;

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) headers.set(key, value);
  });

  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  if (hasBody && (path.at(-1) === "photo" || path.includes("documents"))) {
    const size = Number(req.headers.get("content-length"));
    if (!size || size > 5242880) return new NextResponse(null, { status: 413 });
  }
  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: req.method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "upstream_unreachable",
          message: `the API at ${base} did not answer`,
        },
      },
      { status: 502 },
    );
  }

  const body = await upstream.arrayBuffer();
  const responseHeaders = new Headers();
  responseHeaders.set("cache-control", "no-store");
  for (const cookie of upstream.headers.getSetCookie()) responseHeaders.append("set-cookie", cookie);
  const contentType = upstream.headers.get("content-type");
  if (contentType) responseHeaders.set("content-type", contentType);
  return new NextResponse(body, { status: upstream.status, headers: responseHeaders });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
