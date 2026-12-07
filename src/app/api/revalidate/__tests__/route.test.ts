// Coverage for on-demand revalidation and the IndexNow notification that follows it.

import { GET } from "../route";
import type { NextRequest } from "next/server";

const mockRevalidatePath = jest.fn();
const mockSubmitIndexNowUrls = jest.fn();

jest.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

jest.mock("@/lib/indexnow", () => ({
  submitIndexNowUrls: (...args: unknown[]) => mockSubmitIndexNowUrls(...args),
}));

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    }),
  },
}));

const originalEnv = process.env;

function createRequest(params: Record<string, string>) {
  return {
    nextUrl: { searchParams: new URLSearchParams(params) },
  } as NextRequest;
}

describe("GET /api/revalidate", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv, REVALIDATE_TOKEN: "revalidate-test-token" };
    mockSubmitIndexNowUrls.mockResolvedValue({
      submitted: true,
      urlCount: 1,
    });
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("rejects a missing or wrong token before touching the cache", async () => {
    const response = await GET(createRequest({ path: "/blog/soevn-effekt" }));

    expect(response.status).toBe(401);
    expect(mockRevalidatePath).not.toHaveBeenCalled();
    expect(mockSubmitIndexNowUrls).not.toHaveBeenCalled();
  });

  it("revalidates a concrete path and submits it to IndexNow", async () => {
    const response = await GET(
      createRequest({
        path: "/ordbog/laendesmerter",
        token: "revalidate-test-token",
      })
    );

    expect(response.status).toBe(200);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/ordbog/laendesmerter");
    expect(mockSubmitIndexNowUrls).toHaveBeenCalledWith([
      "/ordbog/laendesmerter",
    ]);
    await expect(response.json()).resolves.toMatchObject({
      revalidated: true,
      path: "/ordbog/laendesmerter",
      indexNow: { submitted: true, urlCount: 1 },
    });
  });

  it("still revalidates when IndexNow is skipped", async () => {
    mockSubmitIndexNowUrls.mockResolvedValue({
      submitted: false,
      urlCount: 0,
      reason: "no-public-urls",
    });

    const response = await GET(
      createRequest({
        path: "/klinik/*",
        token: "revalidate-test-token",
      })
    );

    expect(response.status).toBe(200);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/klinik", "layout");
    expect(mockSubmitIndexNowUrls).toHaveBeenCalledWith(["/klinik/*"]);
    await expect(response.json()).resolves.toMatchObject({
      revalidated: true,
      indexNow: { submitted: false, urlCount: 0 },
    });
  });
});
