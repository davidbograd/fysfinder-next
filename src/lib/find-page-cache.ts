// Decides how a find-page request hits the 24 hour cache.
// Updated: 2026-12-07 - Canonical HTML stays query-free. Stray params redirect away. Real filters rewrite to a cached path.

import { LocationFilters } from "@/app/find/fysioterapeut/filter-utils";

const FIND_PREFIX = "/find/fysioterapeut/";
const FILTER_KEYS = ["handicap", "online", "ydernummer"] as const;

// A normal path segment. A leading underscore would be a private folder and Next would not route it.
const FILTER_PREFIX_SEGMENT = "filter";

type FilterKeyName = (typeof FILTER_KEYS)[number];

export interface FindPageCacheAction {
  type: "none" | "redirect" | "rewrite";
  pathname: string;
  search: string;
}

interface FindPagePath {
  location: string;
  specialty?: string;
}

function isFilterKey(value: string): value is FilterKeyName {
  return (FILTER_KEYS as readonly string[]).includes(value);
}

function findSegments(pathname: string): string[] | null {
  if (!pathname.startsWith(FIND_PREFIX)) return null;
  const rest = pathname.slice(FIND_PREFIX.length);
  if (!rest) return null;
  return rest.split("/");
}

function publicFindPath(page: FindPagePath): string {
  if (page.specialty) {
    return `${FIND_PREFIX}${page.location}/${page.specialty}`;
  }
  return `${FIND_PREFIX}${page.location}`;
}

function internalFilterPath(page: FindPagePath, filterKey: string): string {
  if (page.specialty) {
    return `${FIND_PREFIX}${FILTER_PREFIX_SEGMENT}/${page.location}/s/${page.specialty}/${filterKey}`;
  }
  return `${FIND_PREFIX}${FILTER_PREFIX_SEGMENT}/${page.location}/${filterKey}`;
}

export function filtersToFilterKey(filters: LocationFilters): string {
  return FILTER_KEYS.filter((key) => filters[key] === true).join("-");
}

export function filtersFromFilterKey(filterKey: string): LocationFilters | null {
  if (!filterKey) return null;

  const parts = filterKey.split("-");
  const filters: LocationFilters = {};
  for (const part of parts) {
    if (!isFilterKey(part) || filters[part]) return null;
    filters[part] = true;
  }

  if (filtersToFilterKey(filters) !== filterKey) return null;
  return filters;
}

function filtersFromSearchParams(params: URLSearchParams): LocationFilters {
  const filters: LocationFilters = {};
  for (const key of FILTER_KEYS) {
    if (params.get(key) === "true") filters[key] = true;
  }
  return filters;
}

function canonicalFilterQuery(filters: LocationFilters): string {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    if (filters[key] === true) params.set(key, "true");
  }
  return params.toString();
}

function searchWithoutNextInternals(params: URLSearchParams): string {
  const kept = new URLSearchParams();
  params.forEach((value, key) => {
    if (key.startsWith("_")) return;
    kept.append(key, value);
  });
  return kept.toString();
}

function parseInternalFilterPath(
  segments: string[],
): (FindPagePath & { filterKey: string }) | null {
  if (segments[0] !== FILTER_PREFIX_SEGMENT) return null;
  if (segments.length === 3) {
    return { location: segments[1], filterKey: segments[2] };
  }
  // "s" is a static segment so it does not clash with the location filter's [filterKey].
  if (segments.length === 5 && segments[2] === "s") {
    return {
      location: segments[1],
      specialty: segments[3],
      filterKey: segments[4],
    };
  }
  return null;
}

function parsePublicFindPath(segments: string[]): FindPagePath | null {
  if (segments.length === 1) return { location: segments[0] };
  if (segments.length === 2) return { location: segments[0], specialty: segments[1] };
  return null;
}

const NONE: FindPageCacheAction = { type: "none", pathname: "", search: "" };

export function resolveFindPageCache(url: URL): FindPageCacheAction {
  const segments = findSegments(url.pathname);
  if (!segments) return NONE;

  const internal = parseInternalFilterPath(segments);
  if (internal) {
    const filters = filtersFromFilterKey(internal.filterKey);
    return {
      type: "redirect",
      pathname: publicFindPath(internal),
      search: filters ? canonicalFilterQuery(filters) : "",
    };
  }

  const page = parsePublicFindPath(segments);
  if (!page) return NONE;

  const incoming = searchWithoutNextInternals(url.searchParams);
  const canonical = canonicalFilterQuery(filtersFromSearchParams(url.searchParams));
  if (incoming !== canonical) {
    return { type: "redirect", pathname: url.pathname, search: canonical };
  }
  if (!canonical) return NONE;

  return {
    type: "rewrite",
    pathname: internalFilterPath(page, filtersToFilterKey(filtersFromSearchParams(url.searchParams))),
    search: "",
  };
}
