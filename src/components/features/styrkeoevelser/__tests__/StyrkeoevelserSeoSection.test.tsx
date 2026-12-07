import { render, screen } from "@testing-library/react";
import { StyrkeoevelserSeoSection } from "@/components/features/styrkeoevelser/StyrkeoevelserSeoSection";
import { styrkeoevelserMdxProseClassName } from "@/components/features/styrkeoevelser/styrkeoevelser-mdx-prose";

jest.mock("@/components/features/styrkeoevelser/StyrkeoevelserMdxBody", () => ({
  StyrkeoevelserMdxBody: ({
    flushFirstBlock,
  }: {
    flushFirstBlock?: boolean;
  }) => (
    <div
      data-testid="mdx-body"
      data-flush={flushFirstBlock ? "true" : "false"}
    />
  ),
}));

describe("StyrkeoevelserSeoSection", () => {
  it("lets the SEO column fill the row and lines it up with the TOC", () => {
    render(
      <StyrkeoevelserSeoSection
        headings={[{ text: "Træning af arm", id: "traening-af-arm" }]}
        source="## Træning af arm"
        currentPagePath="/styrkeoevelser/arm"
      />
    );

    expect(
      screen.getByRole("heading", { name: "Indholdsfortegnelse" })
    ).toBeInTheDocument();

    const column = screen.getByTestId("mdx-body").parentElement;
    expect(column).toHaveClass("flex-1", "min-w-0", "w-full", "lg:pt-6");
    expect(column).not.toHaveClass("max-w-2xl");
    expect(screen.getByTestId("mdx-body")).toHaveAttribute("data-flush", "true");
  });

  it("does not pad the column when there is no table of contents", () => {
    render(
      <StyrkeoevelserSeoSection
        headings={[]}
        source="## Træning af arm"
        currentPagePath="/styrkeoevelser/arm"
      />
    );

    const column = screen.getByTestId("mdx-body").parentElement;
    expect(column).not.toHaveClass("lg:pt-6");
    expect(
      screen.queryByRole("heading", { name: "Indholdsfortegnelse" })
    ).not.toBeInTheDocument();
  });
});

describe("styrkeoevelserMdxProseClassName", () => {
  it("uses the shared markdown table styling", () => {
    const className = styrkeoevelserMdxProseClassName(false);

    expect(className).toContain("prose-th:bg-logo-blue");
    expect(className).toContain("prose-th:text-white");
    expect(className).toContain("prose-td:border");
    expect(className).toContain("prose-table:border-collapse");
    expect(className).not.toContain("!mt-0");
  });

  it("drops the first block's top margin when the TOC sits beside it", () => {
    expect(styrkeoevelserMdxProseClassName(true)).toContain(
      "[&>*:first-child]:!mt-0"
    );
  });
});
