// Updated: 2026-12-07 - Balance tool headings, outline card photos, and deepen the shadow only for a fine pointer.
import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import VaerktoejerStructuredData from "@/components/seo/VaerktoejerStructuredData";
import {
  groupToolsByCategory,
  TOOL_CATEGORY_ORDER,
  releasedTools,
  Tool,
} from "@/lib/tools/registry";

function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link href={tool.href} className="group">
      <div className="overflow-hidden rounded-lg bg-white shadow-md transition-shadow duration-150 ease-[var(--ease-out)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:shadow-lg">
        <div className="relative aspect-[16/9]">
          <Image
            src={tool.imageUrl}
            alt={tool.imageAlt}
            fill
            className="object-cover outline outline-1 -outline-offset-1 outline-black/10"
          />
        </div>
        <div className="p-6">
          <h2 className="mb-2 text-balance text-xl font-semibold text-gray-900 group-hover:text-logo-blue">
            {tool.title}
          </h2>
          <p className="text-pretty text-gray-600">{tool.description}</p>
        </div>
      </div>
    </Link>
  );
}

export const metadata: Metadata = {
  title: "Gratis værktøjer og beregnere | Træning - Kost – Sundhed",
};

export default function ToolsPage() {
  const breadcrumbItems = [{ text: "Værktøjer" }];

  const groupedTools = groupToolsByCategory();
  const sectionOrder = TOOL_CATEGORY_ORDER;

  return (
    <div className="container mx-auto py-8">
      <VaerktoejerStructuredData
        type="overview"
        name="Gratis værktøjer og beregnere til bedre træning, kost og sundhed"
        description="Her finder du gratis værktøjer og beregnere til at forbedre din træning, kost og sundhed."
        breadcrumbs={breadcrumbItems}
        tools={releasedTools}
      />
      <div className="max-w-7xl mx-auto">
        <div className="mb-12">
          <h1 className="mb-4 text-balance text-3xl font-bold md:text-4xl">
            Gratis værktøjer og beregnere til bedre træning, kost og sundhed
          </h1>
          <p className="text-pretty text-xl text-gray-600">
            Her finder du gratis værktøjer og beregnere til at forbedre din
            træning, kost og sundhed.
          </p>
        </div>
        {/* Render tools grouped by type in specified order */}
        <div className="space-y-12 mb-16">
          {sectionOrder.map((type) => {
            const toolsInSection = groupedTools[type];
            if (!toolsInSection || toolsInSection.length === 0) return null;

            return (
              <div key={type}>
                <h2 className="mb-4 text-balance text-2xl font-semibold">{type}</h2>
                {type === "Kost & ernæring værktøjer" && (
                  <p className="text-pretty text-gray-600 mb-6">
                    Få kontrol over din kost og ernæring med vores brugervenlige
                    værktøjer og beregnere. Beregn dine kalorier, lav kostplaner,
                    planlæg dine sunde måltider og find den rette balance til at
                    opnå dine mål.
                  </p>
                )}
                {type === "Sundhed & velvære værktøjer" && (
                  <p className="text-pretty text-gray-600 mb-6">
                    Opnå et sundere liv med vores værktøjer, der støtter dig med
                    dit generelle velvære. Fra holdningsanalyse til
                    livsstilsændringer, guider værktøjerne dig med at nå dit
                    sundhedspotentiale.
                  </p>
                )}
                {type === "Forstå din MR og DEXA scanning" && (
                  <div className="mb-6">
                    <p className="text-pretty text-gray-600">
                      Medicinske scanningsresultater kan være svære at forstå. Få
                      dine MR- og DEXA-scanninger forklaret i letforståeligt
                      dansk, og forstå din sundhedstilstand bedre.
                    </p>
                  </div>
                )}
                {type === "Træning & bevægelse værktøjer" && (
                  <p className="text-pretty text-gray-600 mb-6">
                    Optimer din træning og bevægelse med vores værktøjer, der hjælper
                    dig med at blive stærkere og mere fleksibel. Uanset om du er
                    nybegynder eller erfaren.
                  </p>
                )}
                {type === "Graviditet & fertilitet værktøjer" && (
                  <p className="text-pretty text-gray-600 mb-6">
                    Prøver du at blive gravid, eller er du allerede gravid? Find
                    dine frugtbare dage, beregn din terminsdato og følg med i,
                    hvilken graviditetsuge du er i.
                  </p>
                )}
                <div className="grid md:grid-cols-2 gap-8">
                  {toolsInSection.map((tool) => (
                    <ToolCard key={tool.href + tool.title} tool={tool} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
