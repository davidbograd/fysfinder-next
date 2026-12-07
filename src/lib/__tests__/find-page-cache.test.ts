// Updated: 2026-12-07 - Canonical find URLs stay cacheable; stray params redirect and real filters rewrite.

import { filtersFromFilterKey, resolveFindPageCache } from "../find-page-cache";

function resolve(path: string) {
  return resolveFindPageCache(new URL(path, "https://www.fysfinder.dk"));
}

describe("resolveFindPageCache", () => {
  it("leaves a canonical location, specialty, and Danmark URL on the cached route", () => {
    expect(resolve("/find/fysioterapeut/aarhus")).toEqual({
      type: "none",
      pathname: "",
      search: "",
    });
    expect(resolve("/find/fysioterapeut/aarhus/ryg")).toEqual({
      type: "none",
      pathname: "",
      search: "",
    });
    expect(resolve("/find/fysioterapeut/danmark")).toEqual({
      type: "none",
      pathname: "",
      search: "",
    });
    expect(resolve("/find/fysioterapeut/danmark/sport")).toEqual({
      type: "none",
      pathname: "",
      search: "",
    });
  });

  it("ignores Next.js internal query params", () => {
    expect(resolve("/find/fysioterapeut/danmark?_rsc=abc")).toEqual({
      type: "none",
      pathname: "",
      search: "",
    });
  });

  it("redirects stray params off the canonical URL", () => {
    expect(
      resolve("/find/fysioterapeut/aarhus?utm_source=google&utm_medium=cpc"),
    ).toEqual({
      type: "redirect",
      pathname: "/find/fysioterapeut/aarhus",
      search: "",
    });
    expect(
      resolve("/find/fysioterapeut/danmark/sport?fbclid=1&gclid=2"),
    ).toEqual({
      type: "redirect",
      pathname: "/find/fysioterapeut/danmark/sport",
      search: "",
    });
  });

  it("drops stray params and keeps real filters in canonical order", () => {
    expect(
      resolve(
        "/find/fysioterapeut/danmark?utm_source=newsletter&ydernummer=true&online=true",
      ),
    ).toEqual({
      type: "redirect",
      pathname: "/find/fysioterapeut/danmark",
      search: "online=true&ydernummer=true",
    });
    expect(
      resolve("/find/fysioterapeut/aarhus/ryg?ydernummer=false&handicap=true"),
    ).toEqual({
      type: "redirect",
      pathname: "/find/fysioterapeut/aarhus/ryg",
      search: "handicap=true",
    });
  });

  it("rewrites a real filter query onto the cached filter path", () => {
    expect(resolve("/find/fysioterapeut/danmark?online=true")).toEqual({
      type: "rewrite",
      pathname: "/find/fysioterapeut/filter/danmark/online",
      search: "",
    });
    expect(
      resolve("/find/fysioterapeut/aarhus/ryg?handicap=true&online=true&_rsc=1"),
    ).toEqual({
      type: "rewrite",
      pathname: "/find/fysioterapeut/filter/aarhus/s/ryg/handicap-online",
      search: "",
    });
    expect(
      resolve(
        "/find/fysioterapeut/odense?handicap=true&online=true&ydernummer=true",
      ),
    ).toEqual({
      type: "rewrite",
      pathname:
        "/find/fysioterapeut/filter/odense/handicap-online-ydernummer",
      search: "",
    });
  });

  it("sends a direct visit to the internal filter path back to the public query URL", () => {
    expect(resolve("/find/fysioterapeut/filter/danmark/online")).toEqual({
      type: "redirect",
      pathname: "/find/fysioterapeut/danmark",
      search: "online=true",
    });
    expect(
      resolve("/find/fysioterapeut/filter/aarhus/s/ryg/handicap-ydernummer"),
    ).toEqual({
      type: "redirect",
      pathname: "/find/fysioterapeut/aarhus/ryg",
      search: "handicap=true&ydernummer=true",
    });
    expect(resolve("/find/fysioterapeut/filter/aarhus/nope")).toEqual({
      type: "redirect",
      pathname: "/find/fysioterapeut/aarhus",
      search: "",
    });
  });

  it("ignores other routes", () => {
    expect(resolve("/klinik/test")).toEqual({
      type: "none",
      pathname: "",
      search: "",
    });
    expect(resolve("/find/fysioterapeut")).toEqual({
      type: "none",
      pathname: "",
      search: "",
    });
  });
});

describe("filtersFromFilterKey", () => {
  it("rejects keys that are out of canonical order or unknown", () => {
    expect(filtersFromFilterKey("ydernummer-online")).toBeNull();
    expect(filtersFromFilterKey("online-online")).toBeNull();
    expect(filtersFromFilterKey("")).toBeNull();
  });
});
