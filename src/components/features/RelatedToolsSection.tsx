// Updated: 2026-12-07 - Related tool cards ease their shadow, outline the photo, and balance the title.
import Link from "next/link";
import Image from "next/image";
import { getRelatedTools, type ToolSlug } from "@/lib/tools/registry";

interface RelatedToolsSectionProps {
  currentToolSlug: ToolSlug;
  title?: string;
  description?: string;
}

const RelatedToolsSection = ({ 
  currentToolSlug, 
  title = "Andre nyttige værktøjer", 
  description = "Udforsk vores andre gratis værktøjer og beregnere til at forbedre din sundhed og træning."
}: RelatedToolsSectionProps) => {
  const relatedTools = getRelatedTools(currentToolSlug);

  return (
    <div className="mt-16 pt-8 border-t border-gray-200">
      <div className="mb-8">
        <h2 className="mb-4 text-balance text-2xl font-semibold">{title}</h2>
        <p className="text-pretty text-gray-600">{description}</p>
      </div>
      
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {relatedTools.map((tool) => (
          <Link key={tool.href} href={tool.href} className="group h-full">
            <div className="flex h-full flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow duration-150 ease-[var(--ease-out)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:shadow-md">
              <div className="relative aspect-[16/9] flex-shrink-0">
                <Image
                  src={tool.imageUrl}
                  alt={tool.imageAlt}
                  fill
                  className="object-cover outline outline-1 -outline-offset-1 outline-black/10"
                />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h4 className="mb-2 text-balance text-lg font-semibold text-gray-900 transition-colors group-hover:text-logo-blue">
                  {tool.title}
                </h4>
                <p className="flex-1 text-pretty text-sm text-gray-600">{tool.description}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default RelatedToolsSection;
