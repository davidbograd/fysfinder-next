// Prose classes for strength-training markdown, including the shared table style
// used on tool and SEO pages (logo-blue header, borders, padding).
import { MDX_PROSE_TABLE_HEADER_WRAP } from "@/lib/mdx/mdx-prose-table-classnames";
import { cn } from "@/lib/utils";

export function styrkeoevelserMdxProseClassName(
  flushFirstBlock: boolean
): string {
  return cn(
    "prose prose-lg max-w-none text-pretty text-gray-800",
    "prose-table:mt-4 prose-table:w-full prose-table:border-collapse",
    "prose-th:border prose-th:bg-logo-blue prose-th:px-4 prose-th:py-2 prose-th:text-left prose-th:text-white",
    MDX_PROSE_TABLE_HEADER_WRAP,
    "prose-td:border prose-td:px-4 prose-td:py-2",
    flushFirstBlock && "[&>*:first-child]:!mt-0"
  );
}
