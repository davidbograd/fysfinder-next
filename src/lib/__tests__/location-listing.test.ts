// Updated: 2026-12-07 - Town-centre pins keep the map when every clinic on a page lacks coordinates.

import { Clinic } from "@/app/types";
import {
  applyCityCoordinateFallbacks,
  getLocationMapClinics,
  getSpecialtyMatchCounts,
  LOCATION_MAP_MARKER_LIMIT,
} from "../location-listing";

function makeClinic(
  index: number,
  overrides: Partial<Clinic> = {}
): Clinic {
  return {
    clinics_id: `clinic-${index}`,
    klinikNavn: `Klinik ${index}`,
    antalBehandlere: 1,
    ydernummer: false,
    avgRating: 4,
    ratingCount: 1,
    lokation: "København",
    lokationSlug: "koebenhavn",
    klinikNavnSlug: `klinik-${index}`,
    adresse: "Gade 1",
    postnummer: 2100,
    website: "",
    tlf: "",
    email: "",
    førsteKons: 0,
    opfølgning: 0,
    første_kons_minutter: 0,
    opfølgning_minutter: 0,
    mandag: "",
    tirsdag: "",
    onsdag: "",
    torsdag: "",
    fredag: "",
    lørdag: "",
    søndag: "",
    parkering: "",
    handicapadgang: null,
    god_adgang_verificeret: false,
    holdtræning: "",
    hjemmetræning: "",
    northstar: false,
    om_os: null,
    specialties: [],
    latitude: 55.67 + index * 0.001,
    longitude: 12.56,
    ...overrides,
  };
}

describe("getLocationMapClinics", () => {
  it("keeps slim mappable clinics and caps the marker count", () => {
    const clinics = Array.from({ length: LOCATION_MAP_MARKER_LIMIT + 5 }, (_, index) =>
      makeClinic(index)
    );
    clinics[0] = makeClinic(0, { latitude: null, longitude: null });

    const markers = getLocationMapClinics(clinics);

    expect(markers).toHaveLength(LOCATION_MAP_MARKER_LIMIT);
    expect(markers[0]).toEqual(
      expect.objectContaining({
        clinics_id: "clinic-1",
        klinikNavn: "Klinik 1",
        klinikNavnSlug: "klinik-1",
      })
    );
    expect(markers[0]).not.toHaveProperty("team_members");
    expect(markers[0]).not.toHaveProperty("specialties");
  });

  it("pins an ungeocoded clinic at its town centre when nothing else can be mapped", () => {
    const [clinic] = applyCityCoordinateFallbacks(
      [
        makeClinic(1, {
          latitude: null,
          longitude: null,
          city_id: "oesterbro",
          klinikNavn: "Fibrofys",
        }),
      ],
      new Map([["oesterbro", { latitude: 55.7109795, longitude: 12.57364633 }]])
    );

    const markers = getLocationMapClinics([clinic]);

    expect(markers).toEqual([
      expect.objectContaining({
        clinics_id: "clinic-1",
        klinikNavn: "Fibrofys",
        latitude: 55.7109795,
        longitude: 12.57364633,
      }),
    ]);
  });

  it("keeps precise pins when another clinic on the page is already geocoded", () => {
    const markers = getLocationMapClinics([
      makeClinic(1, {
        latitude: null,
        longitude: null,
        city_latitude: 55.71,
        city_longitude: 12.57,
      }),
      makeClinic(2, { latitude: 56.15, longitude: 10.21 }),
    ]);

    expect(markers.map((marker) => marker.clinics_id)).toEqual(["clinic-2"]);
    expect(markers[0]?.latitude).toBe(56.15);
    expect(markers[0]?.longitude).toBe(10.21);
  });

  it("prefers a clinic's own coordinates over its town centre", () => {
    const markers = getLocationMapClinics([
      makeClinic(1, {
        latitude: 55.69,
        longitude: 12.55,
        city_latitude: 55.71,
        city_longitude: 12.57,
      }),
    ]);

    expect(markers[0]?.latitude).toBe(55.69);
    expect(markers[0]?.longitude).toBe(12.55);
  });

  it("skips a town centre outside the valid coordinate range", () => {
    const markers = getLocationMapClinics([
      makeClinic(1, {
        latitude: null,
        longitude: null,
        city_latitude: 95,
        city_longitude: 12,
      }),
    ]);

    expect(markers).toHaveLength(0);
  });

  it("copies town coordinates only onto clinics that have none", () => {
    const clinics = applyCityCoordinateFallbacks(
      [
        makeClinic(1, { latitude: null, longitude: null, city_id: "city-1" }),
        makeClinic(2, { latitude: 56.1, longitude: 10.2, city_id: "city-1" }),
        makeClinic(3, { latitude: null, longitude: null, city_id: null }),
        makeClinic(4, { latitude: null, longitude: null, city_id: "invalid" }),
      ],
      new Map([
        ["city-1", { latitude: 55.71, longitude: 12.57 }],
        ["invalid", { latitude: 120, longitude: 12 }],
      ])
    );

    expect(clinics[0]?.city_latitude).toBe(55.71);
    expect(clinics[0]?.city_longitude).toBe(12.57);
    expect(clinics[1]?.city_latitude).toBeUndefined();
    expect(clinics[2]?.city_latitude).toBeUndefined();
    expect(clinics[3]?.city_latitude).toBeUndefined();
  });
});

describe("getSpecialtyMatchCounts", () => {
  it("counts clinics per specialty", () => {
    const counts = getSpecialtyMatchCounts(
      [
        makeClinic(1, {
          specialties: [
            {
              specialty_id: "s1",
              specialty_name: "Ryg",
              specialty_name_slug: "ryg",
            },
          ],
        }),
        makeClinic(2, {
          specialties: [
            {
              specialty_id: "s1",
              specialty_name: "Ryg",
              specialty_name_slug: "ryg",
            },
            {
              specialty_id: "s2",
              specialty_name: "Knæ",
              specialty_name_slug: "knae",
            },
          ],
        }),
      ],
      [
        { specialty_id: "s1", specialty_name_slug: "ryg" },
        { specialty_id: "s2", specialty_name_slug: "knae" },
        { specialty_id: "s3", specialty_name_slug: "skulder" },
      ]
    );

    expect(counts).toEqual({ s1: 2, s2: 1, s3: 0 });
  });
});
