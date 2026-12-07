import {
  getExercise,
  getExerciseSlugs,
  getListedExerciseSlugs,
} from "@/lib/styrkeoevelser";

describe("listed styrkeøvelser", () => {
  it("lists every exercise page, including the ones with a demo video", () => {
    const slugs = getExerciseSlugs();
    expect(getListedExerciseSlugs()).toEqual(slugs);

    const withVideo = slugs.filter((slug) => getExercise(slug).videoUrl);
    expect(withVideo.length).toBeGreaterThan(0);

    for (const slug of withVideo) {
      expect(getExercise(slug).unlisted).toBe(false);
      expect(getListedExerciseSlugs()).toContain(slug);
    }
  });

  it("does not keep the removed Physitrack test page", () => {
    expect(getExerciseSlugs()).not.toContain("squat-physitrack-test");
  });
});
