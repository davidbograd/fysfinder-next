import {
  buildIndexNowPayload,
  getIndexNowKey,
  indexNowKeyFileBody,
  resolveIndexNowOrigin,
  submitIndexNowUrls,
  type IndexNowEnv,
} from "../indexnow";

const KEY = "abc123def456";
const ORIGIN = "https://www.fysfinder.dk";

function productionEnv(overrides: IndexNowEnv = {}): IndexNowEnv {
  return {
    INDEXNOW_KEY: KEY,
    NEXT_PUBLIC_SITE_URL: ORIGIN,
    ...overrides,
  };
}

describe("IndexNow", () => {
  const originalEnv = process.env;
  let consoleError: jest.SpyInstance;
  let consoleInfo: jest.SpyInstance;

  beforeEach(() => {
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    consoleInfo = jest.spyOn(console, "info").mockImplementation(() => {});
  });

  afterEach(() => {
    process.env = originalEnv;
    consoleError.mockRestore();
    consoleInfo.mockRestore();
  });

  it("accepts an 8-128 character key and rejects anything else", () => {
    expect(getIndexNowKey({ INDEXNOW_KEY: KEY })).toBe(KEY);
    expect(getIndexNowKey({ INDEXNOW_KEY: "  abc123def456  " })).toBe(KEY);
    expect(getIndexNowKey({ INDEXNOW_KEY: "" })).toBeNull();
    expect(getIndexNowKey({})).toBeNull();
    expect(getIndexNowKey({ INDEXNOW_KEY: "short" })).toBeNull();
    expect(getIndexNowKey({ INDEXNOW_KEY: "has space!!" })).toBeNull();
  });

  it("serves the key file only at the exact public path", () => {
    const env = productionEnv();
    expect(indexNowKeyFileBody(`/${KEY}.txt`, env)).toBe(KEY);
    expect(indexNowKeyFileBody("/robots.txt", env)).toBeNull();
    expect(indexNowKeyFileBody(`/${KEY}.txt/extra`, env)).toBeNull();
    expect(indexNowKeyFileBody("/wrong-key-value.txt", env)).toBeNull();
    expect(indexNowKeyFileBody(`/${KEY}.txt`, {})).toBeNull();
  });

  it("skips localhost and keeps the production origin", () => {
    expect(resolveIndexNowOrigin(undefined, "production")).toBe(ORIGIN);
    expect(resolveIndexNowOrigin(undefined, "development")).toBeNull();
    expect(resolveIndexNowOrigin(undefined, "test")).toBeNull();
    expect(resolveIndexNowOrigin("https://www.fysfinder.dk/", "development")).toBe(
      ORIGIN
    );
    expect(resolveIndexNowOrigin("http://localhost:3000", "production")).toBeNull();
    expect(resolveIndexNowOrigin("http://127.0.0.1:3000", "development")).toBeNull();
  });

  it("builds a payload of changed public URLs on this host", () => {
    const payload = buildIndexNowPayload(
      [
        "/klinik/fysio-odense",
        "https://www.fysfinder.dk/blog/soevn-effekt?utm=1#top",
        "/klinik/fysio-odense/",
        "/klinik/*",
        "/dashboard",
        "/search?q=ryg",
        "https://evil.example/klinik/fysio-odense",
        "/api/revalidate",
      ],
      productionEnv()
    );

    expect(payload).toEqual({
      host: "www.fysfinder.dk",
      key: KEY,
      keyLocation: `${ORIGIN}/${KEY}.txt`,
      urlList: [
        `${ORIGIN}/klinik/fysio-odense`,
        `${ORIGIN}/blog/soevn-effekt`,
      ],
    });
  });

  it("does not build a payload when the key or origin is missing", () => {
    expect(buildIndexNowPayload(["/"], {})).toBeNull();
    expect(
      buildIndexNowPayload(["/"], productionEnv({ NEXT_PUBLIC_SITE_URL: "http://localhost:3000" }))
    ).toBeNull();
  });

  it("posts changed URLs and treats 200 and 202 as success", async () => {
    const fetchImpl = jest.fn().mockResolvedValue({ status: 202 });

    const result = await submitIndexNowUrls(["/ordbog/laendesmerter"], {
      env: productionEnv(),
      fetchImpl,
    });

    expect(result).toEqual({ submitted: true, urlCount: 1, status: 202 });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.indexnow.org/indexnow",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          host: "www.fysfinder.dk",
          key: KEY,
          keyLocation: `${ORIGIN}/${KEY}.txt`,
          urlList: [`${ORIGIN}/ordbog/laendesmerter`],
        }),
      })
    );
  });

  it("skips the network when IndexNow is not configured or the path is private", async () => {
    const fetchImpl = jest.fn();

    await expect(
      submitIndexNowUrls(["/klinik/fysio-odense"], { env: {}, fetchImpl })
    ).resolves.toMatchObject({ submitted: false, reason: "not-configured" });

    await expect(
      submitIndexNowUrls(["/klinik/*"], {
        env: productionEnv(),
        fetchImpl,
      })
    ).resolves.toMatchObject({ submitted: false, reason: "no-public-urls" });

    await expect(
      submitIndexNowUrls(["/klinik/fysio-odense"], {
        env: productionEnv({ NEXT_PUBLIC_SITE_URL: "http://localhost:3000" }),
        fetchImpl,
      })
    ).resolves.toMatchObject({ submitted: false, reason: "local-origin" });

    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("reports a rejected submission without throwing", async () => {
    const fetchImpl = jest.fn().mockResolvedValue({ status: 403 });

    await expect(
      submitIndexNowUrls(["/"], {
        env: productionEnv(),
        fetchImpl,
      })
    ).resolves.toMatchObject({
      submitted: false,
      reason: "rejected",
      status: 403,
      urlCount: 1,
    });
  });
});
