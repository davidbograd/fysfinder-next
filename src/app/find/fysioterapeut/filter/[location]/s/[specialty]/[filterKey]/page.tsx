// Cached filter variant of a specialty find page. The public URL stays a query string.
// Updated: 2026-12-07 - Proxy rewrites real filters here so the canonical specialty page can stay cached.

import { notFound } from "next/navigation";
import LocationPage from "../../../../../[location]/page";
import { generateSpecialtyMetadata } from "../../../../../[location]/[specialty]/page";
import { filtersFromFilterKey } from "@/lib/find-page-cache";

export const revalidate = 86400;

interface FilterPageProps {
  params: Promise<{ location: string; specialty: string; filterKey: string }>;
}

async function readFilters(params: FilterPageProps["params"]) {
  const resolved = await params;
  const filters = filtersFromFilterKey(resolved.filterKey);
  if (!filters) notFound();
  return { resolved, filters };
}

export async function generateMetadata({ params }: FilterPageProps) {
  const { resolved, filters } = await readFilters(params);
  return generateSpecialtyMetadata(
    Promise.resolve({
      location: resolved.location,
      specialty: resolved.specialty,
    }),
    filters,
  );
}

export default async function FilteredSpecialtyPage({ params }: FilterPageProps) {
  const { resolved, filters } = await readFilters(params);
  return (
    <LocationPage
      params={Promise.resolve({
        location: resolved.location,
        specialty: resolved.specialty,
      })}
      filters={filters}
    />
  );
}
