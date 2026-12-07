import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { slugify } from "@/app/utils/slugify";
import { FaqSection } from "@/components/features/faq/FaqSection";

const title = "Ofte stillede spørgsmål om ægløsning";

describe("FaqSection", () => {
  it("uses the Danish slug as the heading id and emits FAQPage schema", async () => {
    const user = userEvent.setup();

    render(
      <FaqSection
        title={title}
        items={[
          {
            question: "Hvornår har jeg ægløsning?",
            answer: <p>Omkring midt i cyklus.</p>,
            answerText: "Omkring midt i cyklus.",
          },
          {
            question: "Kan beregningen ændre sig?",
            answer: <p>Ja, efter en scanning.</p>,
            answerText: "Ja, efter en scanning.",
          },
        ]}
      />
    );

    const heading = screen.getByRole("heading", { name: title });
    expect(heading).toHaveAttribute("id", slugify(title));
    expect(heading.id).toBe("ofte-stillede-spoergsmaal-om-aegloesning");

    const schema = document.querySelector(
      'script[type="application/ld+json"]'
    );
    expect(schema).not.toBeNull();
    const json = JSON.parse(schema?.textContent ?? "{}");
    expect(json["@type"]).toBe("FAQPage");
    expect(json.mainEntity).toHaveLength(2);
    expect(json.mainEntity[0].name).toBe("Hvornår har jeg ægløsning?");
    expect(json.mainEntity[0].acceptedAnswer.text).toBe(
      "Omkring midt i cyklus."
    );

    const firstQuestion = screen.getByRole("button", {
      name: "Hvornår har jeg ægløsning?",
    });
    expect(firstQuestion).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByText("Omkring midt i cyklus.").closest("[aria-hidden='true']")
    ).not.toBeNull();

    await user.click(firstQuestion);

    expect(firstQuestion).toHaveAttribute("aria-expanded", "true");
    const visibleAnswer = screen
      .getAllByText("Omkring midt i cyklus.")
      .find((node) => !node.closest("[aria-hidden='true']"));
    expect(visibleAnswer).toBeVisible();
  });
});
