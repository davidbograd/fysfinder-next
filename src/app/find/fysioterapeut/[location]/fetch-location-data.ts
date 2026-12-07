// Location listing data fetching shared by the find page and load-more action.
// Updated: 2026-12-07 - Ungeocoded clinics pick up their town centre so the find-page map can still render.

import { cache } from "react";
import {
  Clinic,
  City,
  ClinicWithDistance,
  DBClinicResponse,
  LocationPageData,
  NearbyCity,
  SpecialtyWithSeo,
} from "@/app/types/index";
import {
  getPrimaryRankingContext,
  getRankingPolicy,
  isPremiumListingActive,
  resolvePremiumListing,
  sortClinicsByPolicy,
} from "@/lib/clinic-entitlements";
import { CACHE_TIMES } from "@/lib/cache-config";
import {
  applyCityCoordinateFallbacks,
  clinicHasMapCoordinates,
} from "@/lib/location-listing";
import { LocationFilters } from "@/app/find/fysioterapeut/filter-utils";

type FetchRetryOptions = RequestInit & {
  next?: {
    revalidate: number;
  };
};

interface NearbyClinicSpecialty {
  specialty_name: string;
}

interface NearbyClinicFilterable {
  clinic_specialties?: NearbyClinicSpecialty[];
}

interface NearbyRankingClinic extends ClinicWithDistance, NearbyClinicFilterable {}

async function fetchWithRetry(
  url: string,
  options: FetchRetryOptions,
  retries = 3,
  delay = 1000
): Promise<unknown> {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay * (i + 1)));
    }
  }
}

function isValidClinicResponse(data: unknown): data is DBClinicResponse {
  if (!data || typeof data !== "object") return false;
  const clinic = data as Partial<DBClinicResponse>;
  return (
    "clinics_id" in clinic &&
    "klinikNavn" in clinic &&
    "clinic_specialties" in clinic &&
    Array.isArray(clinic.clinic_specialties)
  );
}

function mapDBClinicToClinic(dbClinic: DBClinicResponse): Clinic {
  const clinic = {
    ...dbClinic,
    specialties: dbClinic.clinic_specialties.map((cs) => cs.specialty),
    team_members: dbClinic.clinic_team_members || [],
    insurances: dbClinic.clinic_insurances?.map((ci) => ci.insurance) || [],
    extraServices: dbClinic.clinic_services?.map((cs) => cs.service) || [],
    premium_listing: resolvePremiumListing(dbClinic.premium_listings),
  };
  return clinic;
}

function applyClinicFilters(url: string, filters?: LocationFilters): string {
  let nextUrl = url;
  if (filters?.ydernummer) nextUrl += "&ydernummer=eq.true";
  if (filters?.handicap) nextUrl += "&handicapadgang=eq.true";
  if (filters?.online) nextUrl += "&online_fysioterapeut=eq.true";
  return nextUrl;
}

/**
 * Online clinics treat patients anywhere, so a city's online listing shows the clinics
 * based in that city first and every other online clinic in Denmark after them.
 */
export function orderCityOnlineClinics<T extends { clinics_id: string }>(
  localClinics: T[],
  nationalClinics: T[]
): T[] {
  const localIds = new Set(localClinics.map((clinic) => clinic.clinics_id));
  return [
    ...localClinics,
    ...nationalClinics.filter((clinic) => !localIds.has(clinic.clinics_id)),
  ];
}

const CITY_COORDINATE_CHUNK_SIZE = 80;

interface CityCoordinateRow {
  id: string;
  latitude: number | null;
  longitude: number | null;
}

async function fetchCityCoordinatesById(
  cityIds: string[],
  fetchOptions: FetchRetryOptions
): Promise<Map<string, { latitude: number; longitude: number }>> {
  const coordinates = new Map<string, { latitude: number; longitude: number }>();
  const uniqueIds = [...new Set(cityIds)];

  for (let index = 0; index < uniqueIds.length; index += CITY_COORDINATE_CHUNK_SIZE) {
    const chunk = uniqueIds.slice(index, index + CITY_COORDINATE_CHUNK_SIZE);
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/cities?select=id,latitude,longitude&id=in.(${chunk.join(",")})`;
    const rows = (await fetchWithRetry(url, fetchOptions)) as CityCoordinateRow[] | null;
    if (!Array.isArray(rows)) continue;

    for (const row of rows) {
      if (typeof row?.id !== "string") continue;
      if (typeof row.latitude !== "number" || typeof row.longitude !== "number") continue;
      coordinates.set(row.id, {
        latitude: row.latitude,
        longitude: row.longitude,
      });
    }
  }

  return coordinates;
}

async function withCityCoordinateFallbacks(
  clinics: Clinic[],
  fetchOptions: FetchRetryOptions
): Promise<Clinic[]> {
  const cityIds = clinics.flatMap((clinic) => {
    if (clinicHasMapCoordinates(clinic) || !clinic.city_id) return [];
    return [clinic.city_id];
  });
  if (cityIds.length === 0) return clinics;

  try {
    const coordinates = await fetchCityCoordinatesById(cityIds, fetchOptions);
    return applyCityCoordinateFallbacks(clinics, coordinates);
  } catch (error) {
    console.error("City coordinate fallback failed:", error);
    return clinics;
  }
}

function mapValidClinics(clinicsData: unknown): Clinic[] {
  const validClinics = Array.isArray(clinicsData)
    ? clinicsData.filter(isValidClinicResponse)
    : [];
  return validClinics.map(mapDBClinicToClinic);
}

function filterNearbyClinicsBySpecialty<T extends NearbyClinicFilterable>(
  nearbyClinics: T[],
  specialties: SpecialtyWithSeo[],
  specialtySlug?: string
): T[] {
  if (!specialtySlug || nearbyClinics.length === 0) return nearbyClinics;

  const specialtyNameToSlug = new Map(
    specialties.map((specialty) => [
      specialty.specialty_name,
      specialty.specialty_name_slug,
    ])
  );

  return nearbyClinics.filter((clinic) => {
    if (!clinic.clinic_specialties || !Array.isArray(clinic.clinic_specialties))
      return false;

    return clinic.clinic_specialties.some((specialty) => {
      const specialtySlugFromName = specialtyNameToSlug.get(
        specialty.specialty_name
      );
      return specialtySlugFromName === specialtySlug;
    });
  });
}

interface LocationFetchContext {
  headers: Record<string, string>;
  fetchOptions: FetchRetryOptions;
  specialtiesUrl: string;
  locationSlug: string;
  specialtySlug?: string;
  filters?: LocationFilters;
  primaryRankingPolicy: ReturnType<typeof getRankingPolicy>;
  nearbyRankingPolicy: ReturnType<typeof getRankingPolicy>;
}

async function fetchDanmarkLocationData(
  context: LocationFetchContext
): Promise<LocationPageData> {
  const { specialtiesUrl, fetchOptions, specialtySlug, filters, primaryRankingPolicy } =
    context;

  let clinicsUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/clinics?select=*,clinic_specialties(specialty:specialties(specialty_id,specialty_name,specialty_name_slug)),premium_listings(id,start_date,end_date,booking_link)`;

  if (specialtySlug) {
    clinicsUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/clinics?select=*,clinic_specialties(specialty:specialties(specialty_id,specialty_name,specialty_name_slug)),premium_listings(id,start_date,end_date,booking_link),filtered_specialties:clinic_specialties!inner(specialty:specialties!inner(specialty_name_slug))&filtered_specialties.specialties.specialty_name_slug=eq.${specialtySlug}`;
  }

  clinicsUrl = applyClinicFilters(clinicsUrl, filters);

  const [specialties, clinicsData] = await Promise.all([
    fetchWithRetry(specialtiesUrl, fetchOptions) as Promise<SpecialtyWithSeo[]>,
    fetchWithRetry(clinicsUrl, fetchOptions),
  ]);

  const clinics = mapValidClinics(clinicsData);

  return {
    city: null,
    clinics: sortClinicsByPolicy(clinics, primaryRankingPolicy),
    nearbyClinicsList: [],
    nearbyCities: [],
    specialties,
  };
}

async function fetchCityOnlineClinics(
  context: LocationFetchContext,
  city: City
): Promise<Clinic[]> {
  const { fetchOptions, specialtySlug, filters, primaryRankingPolicy } = context;

  const select = specialtySlug
    ? `select=*,clinic_specialties(specialty:specialties(specialty_id,specialty_name,specialty_name_slug)),clinic_team_members(id,name,role,image_url,display_order),premium_listings(id,start_date,end_date,booking_link),filtered_specialties:clinic_specialties!inner(specialty:specialties!inner(specialty_name_slug))&filtered_specialties.specialties.specialty_name_slug=eq.${specialtySlug}`
    : `select=*,clinic_specialties(specialty:specialties(specialty_id,specialty_name,specialty_name_slug)),clinic_team_members(id,name,role,image_url,display_order),premium_listings(id,start_date,end_date,booking_link)`;
  const nationalUrl = applyClinicFilters(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/clinics?${select}`,
    filters
  );

  // One national query is enough: the city's own clinics are a subset of it.
  const clinics = sortClinicsByPolicy(
    mapValidClinics(await fetchWithRetry(nationalUrl, fetchOptions)),
    primaryRankingPolicy
  );
  return orderCityOnlineClinics(
    clinics.filter((clinic) => clinic.city_id === city.id),
    clinics
  );
}

async function fetchCityLocationData(
  context: LocationFetchContext
): Promise<LocationPageData> {
  const {
    headers,
    fetchOptions,
    specialtiesUrl,
    locationSlug,
    specialtySlug,
    filters,
    primaryRankingPolicy,
    nearbyRankingPolicy,
  } = context;

  const [specialties, cityData] = await Promise.all([
    fetchWithRetry(specialtiesUrl, fetchOptions) as Promise<SpecialtyWithSeo[]>,
    fetchWithRetry(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/cities?bynavn_slug=eq.${locationSlug}&select=*`,
      fetchOptions
    ) as Promise<City[]>,
  ]);

  const city = cityData[0] || null;
  if (!city)
    return {
      city: null,
      clinics: [],
      nearbyClinicsList: [],
      nearbyCities: [],
      specialties,
    };

  if (filters?.online) {
    return {
      city,
      clinics: await fetchCityOnlineClinics(context, city),
      nearbyClinicsList: [],
      nearbyCities: [],
      specialties,
    };
  }

  let clinicsUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/clinics?select=*,clinic_specialties(specialty:specialties(specialty_id,specialty_name,specialty_name_slug)),clinic_team_members(id,name,role,image_url,display_order),premium_listings(id,start_date,end_date,booking_link)&city_id=eq.${city.id}`;
  if (specialtySlug) {
    clinicsUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/clinics?select=*,clinic_specialties(specialty:specialties(specialty_id,specialty_name,specialty_name_slug)),clinic_team_members(id,name,role,image_url,display_order),premium_listings(id,start_date,end_date,booking_link),filtered_specialties:clinic_specialties!inner(specialty:specialties!inner(specialty_name_slug))&city_id=eq.${city.id}&filtered_specialties.specialties.specialty_name_slug=eq.${specialtySlug}`;
  }

  let premiumClinicsUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/clinics?select=*,clinic_specialties(specialty:specialties(specialty_id,specialty_name,specialty_name_slug)),clinic_team_members(id,name,role,image_url,display_order),premium_listings!inner(id,start_date,end_date,booking_link,premium_listing_locations!inner(city_id))&premium_listings.premium_listing_locations.city_id=eq.${city.id}`;
  if (specialtySlug) {
    premiumClinicsUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/clinics?select=*,clinic_specialties(specialty:specialties(specialty_id,specialty_name,specialty_name_slug)),clinic_team_members(id,name,role,image_url,display_order),premium_listings!inner(id,start_date,end_date,booking_link,premium_listing_locations!inner(city_id)),filtered_specialties:clinic_specialties!inner(specialty:specialties!inner(specialty_name_slug))&premium_listings.premium_listing_locations.city_id=eq.${city.id}&filtered_specialties.specialties.specialty_name_slug=eq.${specialtySlug}`;
  }

  clinicsUrl = applyClinicFilters(clinicsUrl, filters);
  premiumClinicsUrl = applyClinicFilters(premiumClinicsUrl, filters);

  const [clinicsData, premiumClinicsData, nearbyData, nearbyCitiesData] =
    await Promise.all([
      fetchWithRetry(clinicsUrl, fetchOptions),
      fetchWithRetry(premiumClinicsUrl, fetchOptions),
      fetchWithRetry(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/get_nearby_clinics`, {
        ...fetchOptions,
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          origin_lat: city.latitude,
          origin_lng: city.longitude,
          max_distance_km: 10,
          exclude_city_id: city.id,
        }),
      }),
      // Reaches further than the clinic list: these are internal links, so one town
      // further out is still useful rather than misleading.
      fetchWithRetry(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/get_nearby_cities_with_clinics`,
        {
          ...fetchOptions,
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({
            origin_lat: city.latitude,
            origin_lng: city.longitude,
            max_distance_km: 20,
            exclude_city_id: city.id,
          }),
        }
      ).catch(() => []),
    ]);

  const clinics = mapValidClinics(clinicsData);
  const premiumClinics = mapValidClinics(premiumClinicsData).filter((clinic) =>
    isPremiumListingActive(clinic.premium_listing)
  );
  const allClinics = [
    ...premiumClinics,
    ...clinics.filter(
      (clinic) => !premiumClinics.some((premium) => premium.clinics_id === clinic.clinics_id)
    ),
  ];

  const nearbyClinics = Array.isArray(nearbyData)
    ? (nearbyData as NearbyRankingClinic[])
    : [];
  const nearbyClinicsList = filterNearbyClinicsBySpecialty(
    nearbyClinics,
    specialties,
    specialtySlug
  );

  return {
    city,
    clinics: sortClinicsByPolicy(allClinics, primaryRankingPolicy),
    nearbyClinicsList: sortClinicsByPolicy(nearbyClinicsList, nearbyRankingPolicy),
    nearbyCities: Array.isArray(nearbyCitiesData)
      ? (nearbyCitiesData as NearbyCity[])
      : [],
    specialties,
  };
}

async function fetchLocationDataUncached(
  locationSlug: string,
  specialtySlug?: string,
  filters?: LocationFilters
): Promise<LocationPageData> {
  const headers = {
    apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
  };

  const fetchOptions = {
    headers,
    next: { revalidate: CACHE_TIMES.LOCATION_PAGE },
  };
  const primaryRankingPolicy = getRankingPolicy(
    getPrimaryRankingContext(locationSlug, specialtySlug, filters)
  );
  const nearbyRankingPolicy = getRankingPolicy("nearby");

  try {
    const specialtiesUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/specialties?select=specialty_id,specialty_name,specialty_name_slug,seo_tekst`;

    const context: LocationFetchContext = {
      headers,
      fetchOptions,
      specialtiesUrl,
      locationSlug,
      specialtySlug,
      filters,
      primaryRankingPolicy,
      nearbyRankingPolicy,
    };

    const pageData =
      locationSlug === "danmark"
        ? await fetchDanmarkLocationData(context)
        : await fetchCityLocationData(context);

    return {
      ...pageData,
      clinics: await withCityCoordinateFallbacks(pageData.clinics, fetchOptions),
    };
  } catch {
    return {
      city: null,
      clinics: [],
      nearbyClinicsList: [],
      nearbyCities: [],
      specialties: [],
    };
  }
}

const fetchLocationDataCached = cache(
  async (
    locationSlug: string,
    specialtySlug: string | undefined,
    ydernummer: boolean,
    handicap: boolean,
    online: boolean
  ): Promise<LocationPageData> => {
    const filters: LocationFilters = {
      ...(ydernummer ? { ydernummer: true } : {}),
      ...(handicap ? { handicap: true } : {}),
      ...(online ? { online: true } : {}),
    };

    return fetchLocationDataUncached(locationSlug, specialtySlug, filters);
  }
);

export async function fetchLocationData(
  locationSlug: string,
  specialtySlug?: string,
  filters?: LocationFilters
): Promise<LocationPageData> {
  // Primitive arguments so React's cache() dedupes calls with equal filters.
  return fetchLocationDataCached(
    locationSlug,
    specialtySlug,
    Boolean(filters?.ydernummer),
    Boolean(filters?.handicap),
    Boolean(filters?.online)
  );
}
