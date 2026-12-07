// Cached filter variant of a location find page. The public URL stays a query string.
// Updated: 2026-12-07 - Proxy rewrites ?online=true and the other real filters here for a 24 hour cache.

import { notFound } from "next/navigation";
import LocationPage, { generateLocationMetadata } from "../../../[location]/page";
import { filtersFromFilterKey } from "@/lib/find-page-cache";

export const revalidate = 86400;

interface FilterPageProps {
  params: Promise<{ location: string; filterKey: string }>;
}

async function readFilters(params: FilterPageProps["params"]) {
  const resolved = await params;
  const filters = filtersFromFilterKey(resolved.filterKey);
  if (!filters) notFound();
  return { resolved, filters };
}

export async function generateMetadata({ params }: FilterPageProps) {
  const { resolved, filters } = await readFilters(params);
  return generateLocationMetadata(
    Promise.resolve({ location: resolved.location }),
    filters,
  );
}

export default async function FilteredLocationPage({ params }: FilterPageProps) {
  const { resolved, filters } = await readFilters(params);
  return (
    <LocationPage
      params={Promise.resolve({ location: resolved.location })}
      filters={filters}
    />
  );
}
