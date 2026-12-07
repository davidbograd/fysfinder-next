// Shared FAQ section. Article pages use the stacked accordion. Marketing pages
// (homepage, clinic landing) use the two-column layout. Both emit FAQPage
// structured data, and the heading id comes from the Danish slugify helper so
// table-of-contents links keep working.
"use client";

import { ReactNode } from "react";
import { slugify } from "@/app/utils/slugify";
import { cn } from "@/lib/utils";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export interface FaqSectionItem {
  question: string;
  answer: ReactNode;
  /** Plain text used in FAQPage JSON-LD. */
  answerText: string;
}

interface FaqSectionProps {
  title: string;
  items: FaqSectionItem[];
  /** `stack` sits in an article column. `split` is the wide marketing layout. */
  layout?: "stack" | "split";
  className?: string;
  containerClassName?: string;
}

function faqPageJsonLd(title: string, items: FaqSectionItem[]): string {
  const mainEntity = items
    .filter((item) => item.question.trim() && item.answerText.trim())
    .map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answerText,
      },
    }));

  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    name: title,
    mainEntity,
  }).replace(/</g, "\\u003c");
}

export function FaqSection({
  title,
  items,
  layout = "stack",
  className,
  containerClassName,
}: FaqSectionProps) {
  if (items.length === 0) return null;

  const headingId = slugify(title);
  const jsonLd = faqPageJsonLd(title, items);
  const isSplit = layout === "split";

  const accordion = (
    <Accordion type="single" collapsible className="w-full">
      {items.map((item, index) => (
        <AccordionItem key={`${headingId}-${index}`} value={`faq-${index}`}>
          <AccordionTrigger
            className={
              isSplit
                ? "text-left text-[24px] leading-snug font-medium text-[#1f2b28] hover:no-underline"
                : "text-left text-base sm:text-lg font-medium leading-snug text-gray-900 text-pretty hover:text-brand-primary hover:no-underline transition-colors"
            }
          >
            {item.question}
          </AccordionTrigger>
          <AccordionContent className="text-left text-gray-700 text-base">
            {item.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );

  const heading = (
    <h2
      id={headingId}
      className={
        isSplit
          ? "text-[40px] leading-tight font-semibold text-[#1f2b28] text-balance"
          : "text-xl sm:text-2xl font-semibold text-gray-900 mb-4 mt-2 pb-2 border-b-2 border-gray-200 text-balance"
      }
    >
      {title}
    </h2>
  );

  const grid = (
    <div className="grid gap-10 lg:grid-cols-[minmax(260px,420px)_1fr] lg:gap-24">
      <div className="self-start lg:sticky lg:top-24">{heading}</div>
      {accordion}
    </div>
  );

  return (
    <section
      aria-labelledby={headingId}
      className={cn(!isSplit && "not-prose mt-12 mb-4", className)}
    >
      {jsonLd.includes('"Question"') ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />
      ) : null}

      {/* Answers stay in the HTML for crawlers while the accordion is closed. */}
      <div className="sr-only" aria-hidden="true">
        {items.map((item, index) => (
          <article key={`seo-${headingId}-${index}`}>
            <h3>{item.question}</h3>
            <p>{item.answerText}</p>
          </article>
        ))}
      </div>

      {isSplit ? (
        containerClassName ? (
          <div className={containerClassName}>{grid}</div>
        ) : (
          grid
        )
      ) : (
        <>
          {heading}
          {accordion}
        </>
      )}
    </section>
  );
}
