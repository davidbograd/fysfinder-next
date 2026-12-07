import fs from "fs";
import path from "path";
import { slugify } from "@/app/utils/slugify";
import { markdownToPlainText } from "@/lib/faq/markdown-to-plain-text";
import { splitMarkdownFaq } from "@/lib/faq/split-markdown-faq";
import { extractTableOfContents } from "@/lib/utils";

const contentRoot = path.join(process.cwd(), "src/content");

function walkMarkdown(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkMarkdown(fullPath, acc);
    } else if (entry.name.endsWith(".md")) {
      acc.push(fullPath);
    }
  }
  return acc;
}

function faqTitleIndex(lines: string[]): number {
  return lines.findIndex((line) =>
    /^(##(?!#)[ \t]+)?Ofte stillede\b/i.test(line)
  );
}

describe("markdownToPlainText", () => {
  it("keeps link text and drops markdown markers", () => {
    expect(
      markdownToPlainText(
        "Se [BMI](/vaerktoejer/bmi-beregner) og **fedtprocent**.\n\n- Første\n- Anden"
      )
    ).toBe("Se BMI og fedtprocent. Første Anden");
  });
});

describe("splitMarkdownFaq", () => {
  it("leaves articles without an FAQ block unchanged", () => {
    const source = "## Hvad er BMI?\n\nBMI er et tal.";
    expect(splitMarkdownFaq(source)).toEqual({
      body: source,
      faq: null,
      trailing: "",
    });
  });

  it("extracts heading questions and keeps a following section", () => {
    const source = [
      "## Før FAQ",
      "",
      "Brødtekst.",
      "",
      "## Ofte stillede spørgsmål om ægløsning",
      "",
      "### Hvornår har jeg ægløsning?",
      "",
      "Omkring midt i cyklus. Se [kalenderen](/vaerktoejer/aegloesningsberegner).",
      "",
      "### **Kan terminen ændre sig?**",
      "",
      "Ja.",
      "",
      "## Referenceliste",
      "",
      "1. Kilde",
    ].join("\n");

    const result = splitMarkdownFaq(source);

    expect(result.body).toContain("## Før FAQ");
    expect(result.body).not.toContain("Ofte stillede");
    expect(result.faq?.title).toBe(
      "Ofte stillede spørgsmål om ægløsning"
    );
    expect(result.faq?.items.map((item) => item.question)).toEqual([
      "Hvornår har jeg ægløsning?",
      "Kan terminen ændre sig?",
    ]);
    expect(result.faq?.items[0].answerMarkdown).toContain("[kalenderen]");
    expect(result.trailing.startsWith("## Referenceliste")).toBe(true);
    expect(slugify(result.faq!.title)).toBe(
      extractTableOfContents(source).find((heading) =>
        heading.text.startsWith("Ofte stillede")
      )?.id
    );
  });

  it("reads plain question lines when the title is not a heading", () => {
    const source = [
      "Intro.",
      "",
      "Ofte stillede spørgsmål om Iskiasøvelser",
      "",
      "Hvad er de bedste øvelser mod iskias?",
      "De bedste øvelser kombinerer stræk og styrke.",
      "",
      "Kan jeg træne cardio med iskias?",
      "Let cardio kan være gavnligt.",
    ].join("\n");

    const result = splitMarkdownFaq(source);

    expect(result.body).toBe("Intro.");
    expect(result.faq?.items).toHaveLength(2);
    expect(result.faq?.items[1].answerMarkdown).toBe(
      "Let cardio kan være gavnligt."
    );
  });

  it("keeps a closing paragraph with the last heading-style answer", () => {
    const source = [
      "Ofte stillede spørgsmål om nervus vagus",
      "",
      "### Hvad kan jeg gøre hjemme?",
      "Prøv vejrtrækning.",
      "",
      "Hvis du vil have hjælp, så find en fysioterapeut.",
    ].join("\n");

    const result = splitMarkdownFaq(source);

    expect(result.faq?.items).toHaveLength(1);
    expect(result.faq?.items[0].answerMarkdown).toContain(
      "find en fysioterapeut"
    );
    expect(result.trailing).toBe("");
  });

  it("matches every FAQ block in the content library", () => {
    const files = walkMarkdown(contentRoot);
    expect(files.length).toBeGreaterThan(100);

    let faqFiles = 0;

    for (const file of files) {
      const source = fs.readFileSync(file, "utf8");
      const lines = source.split(/\r?\n/);
      const titleIndex = faqTitleIndex(lines);
      const result = splitMarkdownFaq(source);

      if (titleIndex === -1) {
        expect(result.faq).toBeNull();
        expect(result.body).toBe(source);
        continue;
      }

      faqFiles += 1;
      expect(result.faq).not.toBeNull();
      expect(result.faq!.items.length).toBeGreaterThan(0);
      expect(result.body).not.toMatch(/^(##[ \t]+)?Ofte stillede\b/im);

      let sectionEnd = lines.length;
      for (let index = titleIndex + 1; index < lines.length; index += 1) {
        if (
          /^##(?!#)[ \t]+\S/.test(lines[index]) &&
          !/^##(?!#)[ \t]+Ofte stillede\b/i.test(lines[index])
        ) {
          sectionEnd = index;
          break;
        }
      }

      const section = lines.slice(titleIndex + 1, sectionEnd);
      const headingQuestions = section
        .filter((line) => /^###(?!#)[ \t]+\S/.test(line))
        .map((line) => {
          const trimmed = line.replace(/^###(?!#)[ \t]+/, "").trim();
          const bold = trimmed.match(/^\*\*(.+)\*\*$/);
          return (bold ? bold[1] : trimmed).trim();
        });

      if (headingQuestions.length > 0) {
        expect(result.faq!.items.map((item) => item.question)).toEqual(
          headingQuestions
        );
      }

      if (sectionEnd < lines.length) {
        expect(result.trailing.startsWith(lines[sectionEnd])).toBe(true);
      }

      const tocHeading = extractTableOfContents(source).find((heading) =>
        /^Ofte stillede\b/i.test(heading.text)
      );
      if (tocHeading) {
        expect(slugify(result.faq!.title)).toBe(tocHeading.id);
      }
    }

    expect(faqFiles).toBeGreaterThan(500);
  });
});
