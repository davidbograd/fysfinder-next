// Updated: 2026-12-07 - Hairline outline on guide images so they separate from the page.
import { Metadata } from "next";
import Image from "next/image";
import { PaceCalculator } from "./components/PaceCalculator";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import WebAppStructuredData from "@/components/seo/VaerktoejerStructuredData";
import RelatedToolsSection from "@/components/features/RelatedToolsSection";
import { TableOfContents } from "@/components/features/blog-og-ordbog/TableOfContents";
import { getPageContent } from "@/lib/pageContent";
import { MDXRemote } from "next-mdx-remote/rsc";
import { buildToolPageMdxOptions } from "@/lib/mdx/build-tool-page-mdx-options";
import { extractTableOfContents } from "@/lib/utils";
import { MdxProseTable } from "@/components/mdx/MdxProseTable";
import { MDX_PROSE_TABLE_HEADER_WRAP } from "@/lib/mdx/mdx-prose-table-classnames";
import { ToolFeedback } from "@/components/features/tools/ToolFeedback";
import { getToolRatingStats } from "@/lib/tools/get-tool-rating-stats";
import { resolvePublishedToolRating } from "@/lib/tools/tool-ratings";

export const revalidate = 86400; // 24 hours ISR (must be a literal for Next.js segment config)

export const metadata: Metadata = {
  title: "Pace beregner | Beregn pace (min/km) og hastighed (km/t) →",
  description:
    "Med Fysfinder&apos;s online pace beregner kan du nemt beregne din løbehastighed i min/km. Uanset om du træner til 5 km, halvmarathon eller et helt marathon.",
  openGraph: {
    title: "Pace beregner | Beregn pace (min/km) og hastighed (km/t) →",
    description:
      "Med Fysfinder&apos;s online pace beregner kan du nemt beregne din løbehastighed i min/km. Uanset om du træner til 5 km, halvmarathon eller et helt marathon.",
    images: [
      {
        url: "/images/vaerktoejer/pace-beregner.png",
        width: 1200,
        height: 630,
        alt: "Pace beregner illustration med løber og stopur",
      },
    ],
    type: "website",
  },
};

// Custom component for rendering images within MDX
const MdxImage = (props: any) => {
  return (
    <div className="relative w-full aspect-[16/10] my-4 sm:my-6">
      <Image
        {...props}
        fill
        className="object-cover rounded-xl outline outline-1 -outline-offset-1 outline-black/10"
        alt={props.alt || "Billede fra pace beregner guide"}
      />
    </div>
  );
};

const mdxComponents = {
  img: MdxImage,
  table: MdxProseTable,
};

export default async function PaceBeregnerPage() {
  const breadcrumbItems = [
    { text: "Værktøjer", link: "/vaerktoejer" },
    { text: "Pace beregner" },
  ];

  const [pageContent, ratingStats] = await Promise.all([
    getPageContent("pace-beregner"),
    getToolRatingStats("pace-beregner"),
  ]);
  const rating = resolvePublishedToolRating("pace-beregner", ratingStats);
  const currentPagePath = "/vaerktoejer/pace-beregner";
  const headings = extractTableOfContents(pageContent);

  return (
    <main className="container mx-auto py-6 sm:py-8">
      <div className="flex flex-col lg:flex-row lg:gap-8">
        <TableOfContents headings={headings} />
        <div className="flex-1 min-w-0 max-w-3xl">
          <WebAppStructuredData
            type="tool"
            name="Pace beregner"
            description="Beregn din løbehastighed (pace) i min/km og hastighed i km/t"
            breadcrumbs={breadcrumbItems}
            toolType="calculator"
            toolSlug="pace-beregner"
            ratingStats={ratingStats}
          />
          <div className="space-y-6 sm:space-y-8">
            <Breadcrumbs items={breadcrumbItems} />
            <div className="space-y-4">
              <h1 className="text-2xl sm:text-3xl font-bold">
                Pace beregner – Beregn nemt din pace (min/km) og løbehastighed (km/t)
              </h1>
              <p className="text-gray-600 text-sm sm:text-base">
                Med Fysfinder&apos;s pace beregner kan du nemt beregne din løbehastighed i
                antal minutter pr. kilometer (løbe pace). Bliv klogere på dine
                løbetider og find din optimale pacing strategi – uanset om du træner
                til 5 km, halvmarathon eller et helt marathon.
              </p>
            </div>

            <div className="space-y-6 pb-8">
              <PaceCalculator rating={rating} />
              <ToolFeedback toolSlug="pace-beregner" />
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-8">
              <p className="text-sm text-gray-700">
                <em>
                  🏃‍♂️ <strong>Træningstip:</strong> Brug din beregnede pace som motivation og
                  pejlemærke – men lyt altid til kroppen undervejs. Små justeringer
                  gør en stor forskel på længere distancer.
                </em>
              </p>
            </div>

            <div className="space-y-12">
              <div className="relative w-full aspect-[16/10] mt-8">
                <Image
                  src="/images/vaerktoejer/pace-beregner.png"
                  alt="Pace beregner illustration med løber og stopur"
                  fill
                  className="object-cover rounded-xl outline outline-1 -outline-offset-1 outline-black/10"
                  priority
                />
              </div>

              {/* SEO Content rendered from Markdown */}
              <div
                className={`prose prose-slate max-w-none 
                 prose-headings:text-gray-900
                 prose-h2:text-xl prose-h2:sm:text-2xl prose-h2:font-semibold prose-h2:mt-12 prose-h2:mb-4
                 prose-h3:text-lg prose-h3:sm:text-xl prose-h3:font-semibold prose-h3:mt-8 prose-h3:mb-2
                 prose-p:text-gray-700 prose-p:mb-4 prose-p:leading-relaxed
                 prose-ul:list-disc prose-ul:ml-6 prose-ul:mb-4 prose-ul:text-gray-700
                 prose-ol:list-decimal prose-ol:ml-6 prose-ol:mb-4 prose-ol:text-gray-700
                 prose-li:mb-2 prose-li:leading-relaxed
                 prose-strong:font-semibold prose-strong:text-gray-900
                 prose-a:text-logo-blue prose-a:no-underline hover:prose-a:underline
                 prose-table:w-full prose-table:border-collapse prose-table:mt-4
                 prose-th:bg-logo-blue prose-th:text-white prose-th:px-4 prose-th:py-2 prose-th:text-left prose-th:border ${MDX_PROSE_TABLE_HEADER_WRAP}
                 prose-td:px-4 prose-td:py-2 prose-td:border
                 [&>*:first-child]:mt-0
                 [&>*:last-child]:mb-0`}
              >
                <MDXRemote
                  source={pageContent}
                  components={mdxComponents}
                  options={buildToolPageMdxOptions(currentPagePath)}
                />
              </div>
            </div>

            <RelatedToolsSection currentToolSlug="pace-beregner" />
          </div>
        </div>
      </div>
    </main>
  );
}
