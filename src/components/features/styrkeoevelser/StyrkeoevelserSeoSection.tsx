// SEO article beside the desktop table of contents on exercise and body-part
// pages. The column fills the row so its right edge lines up with the hero
// and exercise grid. On desktop the opening heading sits level with
// "Indholdsfortegnelse" (the TOC nav's top padding).
import type { ReactNode } from "react";
import { TableOfContents } from "@/components/features/blog-og-ordbog/TableOfContents";
import { StyrkeoevelserMdxBody } from "@/components/features/styrkeoevelser/StyrkeoevelserMdxBody";
import { cn } from "@/lib/utils";

type StyrkeoevelserSeoSectionProps = {
  headings: { text: string; id: string }[];
  source: string;
  currentPagePath: string;
  children?: ReactNode;
};

export const StyrkeoevelserSeoSection = ({
  headings,
  source,
  currentPagePath,
  children,
}: StyrkeoevelserSeoSectionProps) => {
  const hasSidebar = headings.length > 0;

  return (
    <div className="mt-16 flex flex-col lg:flex-row lg:items-start lg:gap-8">
      <TableOfContents headings={headings} />
      <div
        className={cn("min-w-0 w-full flex-1", hasSidebar && "lg:pt-6")}
      >
        <StyrkeoevelserMdxBody
          source={source}
          currentPagePath={currentPagePath}
          flushFirstBlock
        />
        {children}
      </div>
    </div>
  );
};
