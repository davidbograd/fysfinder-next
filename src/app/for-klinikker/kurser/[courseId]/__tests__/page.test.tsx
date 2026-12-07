// Updated: 2026-12-07 - Event schema is emitted only for an upcoming physical course.
import { render, screen } from "@testing-library/react";
import CoursePage, { generateMetadata, generateStaticParams } from "../page";

describe("/for-klinikker/kurser/[courseId]", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("publishes a page for every course", () => {
    const params = generateStaticParams();
    expect(params.map((entry) => entry.courseId)).toContain("ffk-051");
    expect(new Set(params.map((entry) => entry.courseId)).size).toBe(
      params.length,
    );
  });

  it("marks an upcoming physical course up as its own event", async () => {
    jest.useFakeTimers().setSystemTime(Date.parse("2026-12-01T12:00:00Z"));

    const { container } = render(
      await CoursePage({ params: Promise.resolve({ courseId: "ffk-051" }) }),
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "F.O.T.T. grundkursus" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Se kurset hos udbyder/ }),
    ).toHaveAttribute(
      "href",
      "https://www.forenedecare.dk/event/fott-grundkursus-2026/",
    );

    const jsonLd = JSON.parse(
      container.querySelector('script[type="application/ld+json"]')!
        .textContent!,
    );
    const event = jsonLd.find(
      (entry: { "@type": string }) => entry["@type"] === "Event",
    );
    expect(event).toMatchObject({
      name: "F.O.T.T. grundkursus",
      startDate: "2026-12-07",
      endDate: "2026-12-11",
      url: "https://www.fysfinder.dk/for-klinikker/kurser/ffk-051",
      location: {
        "@type": "Place",
        address: { addressLocality: "Ringsted", addressCountry: "DK" },
      },
      offers: { price: 14900, priceCurrency: "DKK" },
    });
  });

  it("keeps a past course on its page without Event schema", async () => {
    jest.useFakeTimers().setSystemTime(Date.parse("2026-12-20T12:00:00Z"));

    const { container } = render(
      await CoursePage({ params: Promise.resolve({ courseId: "ffk-051" }) }),
    );

    expect(screen.getByText("Dette kursus er afholdt.")).toBeInTheDocument();
    const jsonLd = JSON.parse(
      container.querySelector('script[type="application/ld+json"]')!
        .textContent!,
    );
    expect(
      jsonLd.some((entry: { "@type": string }) => entry["@type"] === "Event"),
    ).toBe(false);
  });

  it("sets a canonical URL for the course", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ courseId: "ffk-051" }),
    });

    expect(metadata.alternates?.canonical).toBe(
      "/for-klinikker/kurser/ffk-051",
    );
    expect(metadata.title).toBe(
      "F.O.T.T. grundkursus | Kurser for fysioterapeuter",
    );
  });
});
