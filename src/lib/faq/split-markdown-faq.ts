// Splits a markdown article at its FAQ block so the questions can render in
// the shared FAQ section instead of as a long run of headings.
//
// Recognized titles:
//   ## Ofte stillede ...
//   Ofte stillede ...   (a few glossary articles omit the heading marks)
// Questions are ### headings, or — when those are missing — short lines that
// end with a question mark. The next level-2 heading after the FAQ stays in
// the article (reference lists, closing sections).

export interface MarkdownFaqItem {
  question: string;
  answerMarkdown: string;
}

export interface MarkdownFaqSection {
  title: string;
  items: MarkdownFaqItem[];
}

export interface SplitMarkdownFaqResult {
  body: string;
  faq: MarkdownFaqSection | null;
  trailing: string;
}

interface FaqTitle {
  title: string;
}

function readFaqTitle(line: string): FaqTitle | null {
  const heading = line.match(/^##(?!#)[ \t]+(Ofte stillede\b.*\S)[ \t]*$/i);
  if (heading) {
    return { title: heading[1].trim() };
  }

  const plain = line.match(/^(Ofte stillede\b.*\S)[ \t]*$/i);
  if (plain) {
    return { title: plain[1].trim() };
  }

  return null;
}

function isLevel2Heading(line: string): boolean {
  return /^##(?!#)[ \t]+\S/.test(line);
}

function cleanQuestion(raw: string): string {
  const trimmed = raw.trim();
  const bold = trimmed.match(/^\*\*(.+)\*\*$/);
  if (bold) return bold[1].trim();

  const underscore = trimmed.match(/^__(.+)__$/);
  if (underscore) return underscore[1].trim();

  return trimmed;
}

function isQuestionLine(line: string): boolean {
  if (/^###(?!#)[ \t]+\S/.test(line)) return true;

  const trimmed = line.trim();
  if (!trimmed.endsWith("?")) return false;
  if (trimmed.length < 8 || trimmed.length > 200) return false;
  if (/^[-*|>#]/.test(trimmed)) return false;
  if (trimmed.includes("](")) return false;

  return true;
}

function questionFromLine(line: string): string {
  const heading = line.match(/^###(?!#)[ \t]+(.+?)\s*$/);
  if (heading) return cleanQuestion(heading[1]);
  return cleanQuestion(line);
}

function parseItems(sectionLines: string[]): {
  items: MarkdownFaqItem[];
  preamble: string;
} {
  const usesHeadings = sectionLines.some((line) =>
    /^###(?!#)[ \t]+\S/.test(line)
  );
  const items: MarkdownFaqItem[] = [];
  const preambleLines: string[] = [];
  let question: string | null = null;
  let answerLines: string[] = [];
  let seenQuestion = false;

  const flush = () => {
    if (!question) return;
    const answerMarkdown = answerLines.join("\n").trim();
    if (answerMarkdown) {
      items.push({ question, answerMarkdown });
    }
    question = null;
    answerLines = [];
  };

  for (const line of sectionLines) {
    const isQuestion = usesHeadings
      ? /^###(?!#)[ \t]+\S/.test(line)
      : isQuestionLine(line);

    if (isQuestion) {
      flush();
      seenQuestion = true;
      question = questionFromLine(line);
      continue;
    }

    if (!seenQuestion) {
      preambleLines.push(line);
      continue;
    }

    if (question) {
      answerLines.push(line);
    }
  }

  flush();

  return {
    items,
    preamble: preambleLines.join("\n").trim(),
  };
}

export function splitMarkdownFaq(source: string): SplitMarkdownFaqResult {
  const lines = source.split(/\r?\n/);
  const titleIndex = lines.findIndex((line) => readFaqTitle(line) !== null);

  if (titleIndex === -1) {
    return { body: source, faq: null, trailing: "" };
  }

  const titleMatch = readFaqTitle(lines[titleIndex]);
  if (!titleMatch) {
    return { body: source, faq: null, trailing: "" };
  }

  const title = titleMatch.title;
  let sectionEnd = lines.length;

  for (let index = titleIndex + 1; index < lines.length; index += 1) {
    if (isLevel2Heading(lines[index]) && !readFaqTitle(lines[index])) {
      sectionEnd = index;
      break;
    }
  }

  const { items, preamble } = parseItems(lines.slice(titleIndex + 1, sectionEnd));

  if (items.length === 0) {
    return { body: source, faq: null, trailing: "" };
  }

  const bodyLines = lines.slice(0, titleIndex);
  if (preamble) {
    bodyLines.push("", preamble);
  }

  return {
    body: bodyLines.join("\n").trimEnd(),
    faq: { title, items },
    trailing: lines.slice(sectionEnd).join("\n").trim(),
  };
}
