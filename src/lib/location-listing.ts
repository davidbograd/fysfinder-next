// Helpers for location listing payloads (list page size, JSON-LD cap, slim map markers).
// Updated: 2026-12-07 - A find page whose clinics were never geocoded still gets map pins at their town centre.

import { Clinic } from "@/app/types";

export const LOCATION_LIST_PAGE_SIZE = 10;
export const LOCATION_JSON_LD_ITEM_LIMIT = 20;
export const LOCATION_MAP_MARKER_LIMIT = 40;

export interface LocationMapClinic {
  clinics_id: string;
  klinikNavn: string;
  klinikNavnSlug: string;
  avgRating: number;
  ratingCount: number;
  adresse: string;
  postnummer: number;
  lokation: string;
  latitude?: number | null;
  longitude?: number | null;
  clinic_latitude?: number | null;
  clinic_longitude?: number | null;
}

interface MapCoordinateSource {
  latitude?: number | null;
  longitude?: number | null;
  clinic_latitude?: number | null;
  clinic_longitude?: number | null;
  city_latitude?: number | null;
  city_longitude?: number | null;
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function readCoordinatePair(
  latitudeCandidate: unknown,
  longitudeCandidate: unknown
): { latitude: number; longitude: number } | null {
  const latitude = toFiniteNumber(latitudeCandidate);
  const longitude = toFiniteNumber(longitudeCandidate);
  if (latitude === null || longitude === null) return null;
  if (latitude < -90 || latitude > 90) return null;
  if (longitude < -180 || longitude > 180) return null;
  return { latitude, longitude };
}

function markerCoordinates(
  clinic: MapCoordinateSource,
  allowCityFallback: boolean
): { latitude: number; longitude: number } | null {
  const ownCoordinates =
    readCoordinatePair(clinic.latitude, clinic.longitude) ??
    readCoordinatePair(clinic.clinic_latitude, clinic.clinic_longitude);
  if (ownCoordinates) return ownCoordinates;
  if (!allowCityFallback) return null;
  return readCoordinatePair(clinic.city_latitude, clinic.city_longitude);
}

export function clinicHasMapCoordinates(clinic: MapCoordinateSource): boolean {
  return markerCoordinates(clinic, false) !== null;
}

export function toLocationMapClinic(clinic: Clinic): LocationMapClinic {
  return {
    clinics_id: clinic.clinics_id,
    klinikNavn: clinic.klinikNavn,
    klinikNavnSlug: clinic.klinikNavnSlug,
    avgRating: clinic.avgRating,
    ratingCount: clinic.ratingCount,
    adresse: clinic.adresse,
    postnummer: clinic.postnummer,
    lokation: clinic.lokation,
    latitude: clinic.latitude,
    longitude: clinic.longitude,
    clinic_latitude: clinic.clinic_latitude,
    clinic_longitude: clinic.clinic_longitude,
  };
}

function collectMapMarkers(
  clinics: Clinic[],
  allowCityFallback: boolean
): LocationMapClinic[] {
  const markers: LocationMapClinic[] = [];

  for (const clinic of clinics) {
    if (markers.length >= LOCATION_MAP_MARKER_LIMIT) break;
    const coordinates = markerCoordinates(clinic, allowCityFallback);
    if (!coordinates) continue;
    markers.push({
      ...toLocationMapClinic(clinic),
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
    });
  }

  return markers;
}

// Own coordinates first. Town-centre pins are used when no clinic on the page has any,
// which is what left the map off a specialty page whose only clinic was never geocoded.
export function getLocationMapClinics(clinics: Clinic[]): LocationMapClinic[] {
  const preciseMarkers = collectMapMarkers(clinics, false);
  if (preciseMarkers.length > 0) return preciseMarkers;
  return collectMapMarkers(clinics, true);
}

export function applyCityCoordinateFallbacks(
  clinics: Clinic[],
  coordinatesByCityId: ReadonlyMap<string, { latitude: number; longitude: number }>
): Clinic[] {
  return clinics.map((clinic) => {
    if (clinicHasMapCoordinates(clinic) || !clinic.city_id) return clinic;
    const cityCoordinates = coordinatesByCityId.get(clinic.city_id);
    if (!cityCoordinates) return clinic;
    if (readCoordinatePair(cityCoordinates.latitude, cityCoordinates.longitude) === null) {
      return clinic;
    }
    return {
      ...clinic,
      city_latitude: cityCoordinates.latitude,
      city_longitude: cityCoordinates.longitude,
    };
  });
}

export function getSpecialtyMatchCounts(
  clinics: Array<{
    specialties: Array<{ specialty_name_slug: string }>;
  }>,
  specialties: Array<{ specialty_id: string; specialty_name_slug: string }>
): Record<string, number> {
  return specialties.reduce<Record<string, number>>((counts, specialty) => {
    counts[specialty.specialty_id.toString()] = clinics.filter((clinic) =>
      clinic.specialties.some(
        (item) => item.specialty_name_slug === specialty.specialty_name_slug
      )
    ).length;
    return counts;
  }, {});
}
