// IndexNow: prove host ownership and notify search engines when public URLs change.
// Updated: FYS-165 — key file at /{INDEXNOW_KEY}.txt and submissions to api.indexnow.org.
// https://www.indexnow.org/documentation

const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const DEFAULT_ORIGIN = "https://www.fysfinder.dk";
const INDEXNOW_KEY_PATTERN = /^[A-Za-z0-9-]{8,128}$/;
const MAX_URLS_PER_REQUEST = 10_000;
const SUBMIT_TIMEOUT_MS = 8_000;

const PRIVATE_PATH_PREFIXES = [
  "/dashboard",
  "/auth",
  "/api",
  "/search",
  "/postnumre",
  "/_next",
];

export interface IndexNowEnv {
  INDEXNOW_KEY?: string;
  NEXT_PUBLIC_SITE_URL?: string;
}

export interface IndexNowRequestBody {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

export interface IndexNowSubmitResult {
  submitted: boolean;
  urlCount: number;
  status?: number;
  reason?:
    | "not-configured"
    | "invalid-key"
    | "local-origin"
    | "no-public-urls"
    | "rejected"
    | "request-failed";
}

interface IndexNowTarget {
  key: string;
  origin: string;
  host: string;
  keyLocation: string;
}

function readIndexNowEnv(env?: IndexNowEnv): IndexNowEnv {
  if (env) return env;
  return {
    INDEXNOW_KEY: process.env.INDEXNOW_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  };
}

export function getIndexNowKey(env?: IndexNowEnv): string | null {
  const resolved = readIndexNowEnv(env);
  const key = resolved.INDEXNOW_KEY?.trim() ?? "";
  if (!key) return null;
  if (!INDEXNOW_KEY_PATTERN.test(key)) return null;
  return key;
}

export function indexNowKeyFileBody(
  pathname: string,
  env?: IndexNowEnv
): string | null {
  if (!pathname.endsWith(".txt")) return null;

  const key = getIndexNowKey(env);
  if (!key) return null;
  if (pathname !== `/${key}.txt`) return null;
  return key;
}

export function resolveIndexNowOrigin(
  siteUrl: string | undefined,
  nodeEnv: string | undefined = process.env.NODE_ENV
): string | null {
  const configured = siteUrl?.trim().replace(/\/$/, "") ?? "";
  // Production can omit the site URL and still notify the canonical host.
  // Other environments must set a public origin, so local saves do not ping production.
  const raw = configured || (nodeEnv === "production" ? DEFAULT_ORIGIN : "");
  if (!raw) return null;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const hostname = url.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname.endsWith(".local")
  ) {
    return null;
  }

  return url.origin;
}

export function buildIndexNowPayload(
  pathsOrUrls: string[],
  env?: IndexNowEnv
): IndexNowRequestBody | null {
  const target = readIndexNowTarget(readIndexNowEnv(env));
  if (!target) return null;

  const urlList = collectPublicUrls(pathsOrUrls, target.origin);
  if (urlList.length === 0) return null;

  return {
    host: target.host,
    key: target.key,
    keyLocation: target.keyLocation,
    urlList,
  };
}

export async function submitIndexNowUrls(
  pathsOrUrls: string[],
  options?: {
    env?: IndexNowEnv;
    fetchImpl?: typeof fetch;
  }
): Promise<IndexNowSubmitResult> {
  const env = readIndexNowEnv(options?.env);
  const key = env.INDEXNOW_KEY?.trim() ?? "";

  if (!key) {
    return { submitted: false, urlCount: 0, reason: "not-configured" };
  }

  if (!getIndexNowKey(env)) {
    console.error(
      "INDEXNOW_KEY is set but invalid. Use 8-128 letters, numbers, or dashes."
    );
    return { submitted: false, urlCount: 0, reason: "invalid-key" };
  }

  if (!resolveIndexNowOrigin(env.NEXT_PUBLIC_SITE_URL)) {
    return { submitted: false, urlCount: 0, reason: "local-origin" };
  }

  const body = buildIndexNowPayload(pathsOrUrls, env);
  if (!body) {
    return { submitted: false, urlCount: 0, reason: "no-public-urls" };
  }

  const fetchImpl = options?.fetchImpl ?? fetch;

  try {
    const response = await fetchImpl(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(SUBMIT_TIMEOUT_MS),
    });

    if (response.status !== 200 && response.status !== 202) {
      console.error("IndexNow submission rejected", {
        status: response.status,
        urlCount: body.urlList.length,
      });
      return {
        submitted: false,
        urlCount: body.urlList.length,
        status: response.status,
        reason: "rejected",
      };
    }

    console.info("IndexNow submitted", {
      status: response.status,
      urlCount: body.urlList.length,
    });

    return {
      submitted: true,
      urlCount: body.urlList.length,
      status: response.status,
    };
  } catch (error) {
    console.error("IndexNow submission failed", error);
    return {
      submitted: false,
      urlCount: body.urlList.length,
      reason: "request-failed",
    };
  }
}

function readIndexNowTarget(env: IndexNowEnv): IndexNowTarget | null {
  const key = getIndexNowKey(env);
  const origin = resolveIndexNowOrigin(env.NEXT_PUBLIC_SITE_URL);
  if (!key || !origin) return null;

  const host = new URL(origin).host;
  return {
    key,
    origin,
    host,
    keyLocation: `${origin}/${key}.txt`,
  };
}

function collectPublicUrls(pathsOrUrls: string[], origin: string): string[] {
  const urls = new Set<string>();

  for (const value of pathsOrUrls) {
    const absolute = toPublicUrl(value, origin);
    if (!absolute) continue;
    urls.add(absolute);
    if (urls.size >= MAX_URLS_PER_REQUEST) break;
  }

  return [...urls];
}

function toPublicUrl(value: string, origin: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("*") || trimmed.startsWith("//")) return null;

  const isAbsolute = /^https?:\/\//i.test(trimmed);
  let url: URL;
  try {
    url = isAbsolute
      ? new URL(trimmed)
      : new URL(trimmed.startsWith("/") ? trimmed : `/${trimmed}`, origin);
  } catch {
    return null;
  }

  if (url.origin !== origin) return null;
  if (isPrivatePath(url.pathname)) return null;

  url.search = "";
  url.hash = "";
  if (url.pathname !== "/" && url.pathname.endsWith("/")) {
    url.pathname = url.pathname.replace(/\/+$/, "");
  }

  return url.toString();
}

function isPrivatePath(pathname: string): boolean {
  return PRIVATE_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}
