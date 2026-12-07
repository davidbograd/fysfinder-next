// Specialty page - delegates rendering to LocationPage, provides specialty-specific metadata.
// Updated: 2026-12-07 - 24 hour cache. This route does not read searchParams; the proxy rewrites filters.

import { Metadata } from "next";
import { notFound } from "next/navigation";
import LocationPage, { fetchLocationData } from "../page";
import { SpecialtyWithSeo } from "@/app/types";
import { generateMetaTitle } from "@/lib/headers-and-metatitles";
import { LocationFilters } from "@/app/find/fysioterapeut/filter-utils";
import { buildFindPageSocialMetadata } from "@/lib/og/find-page-social-metadata";
import { resolveFindOgImage } from "@/lib/og/location-og-content";
import { buildSearchUrl } from "@/utils/parameter-normalization";

export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ location: string; specialty: string }>;
}): Promise<Metadata> {
  return generateSpecialtyMetadata(params, {});
}

export async function generateSpecialtyMetadata(
  params: Promise<{ location: string; specialty: string }>,
  filters: LocationFilters,
): Promise<Metadata> {
  const resolvedParams = await params;

  const data = await fetchLocationData(
    resolvedParams.location,
    resolvedParams.specialty,
    filters,
  );
  const specialties = data.specialties;
  const specialty = specialties.find(
    (s: SpecialtyWithSeo) => s.specialty_name_slug === resolvedParams.specialty,
  );

  if (!specialty) return notFound();

  const locationName =
    resolvedParams.location === "danmark" ? "Danmark" : data.city?.bynavn;
  if (!locationName) return notFound();

  const title = generateMetaTitle(
    locationName,
    specialty.specialty_name,
    filters,
    undefined,
    data.city?.location_preposition,
  );

  const filterContext = [];
  if (filters.ydernummer) filterContext.push("med ydernummer");
  if (filters.handicap) filterContext.push("med handicapadgang");
  const filterSuffix =
    filterContext.length > 0 ? ` (${filterContext.join(" og ")})` : "";
  const locationPreposition = data.city?.location_preposition ?? "i";
  const locationPhrase = `${locationPreposition} ${locationName}`;

  const description = `Find ${specialty.specialty_name.toLowerCase()} fysioterapeuter ${locationPhrase}${filterSuffix.toLowerCase()}. Se anmeldelser, priser og book tid online. Start her →`;

  return {
    title,
    description,
    alternates: {
      canonical: buildSearchUrl(
        resolvedParams.location,
        resolvedParams.specialty,
        filters,
      ),
    },
    ...buildFindPageSocialMetadata(
      title,
      description,
      resolveFindOgImage(
        data,
        resolvedParams.location,
        resolvedParams.specialty,
        filters,
      ),
    ),
  };
}

export default async function SpecialtyPage({
  params,
}: {
  params: Promise<{ location: string; specialty: string }>;
}) {
  return <LocationPage params={params} />;
}
