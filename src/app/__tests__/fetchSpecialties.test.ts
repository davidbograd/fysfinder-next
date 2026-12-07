// Updated: 2026-12-07 - Expect specialties sorted A–Å with the Danish locale.
import { fetchSpecialties, type Specialty } from "../utils/cityUtils";

// Mock Supabase client
jest.mock("@/app/utils/supabase/static", () => ({
  createStaticClient: () => ({
    from: () => ({
      select: () => ({
        data: [
          {
            specialty_id: "6",
            specialty_name: "Åndedrætsterapi",
            specialty_name_slug: "aandedraetsterapi",
          },
          {
            specialty_id: "1",
            specialty_name: "Sportsfysioterapi",
            specialty_name_slug: "sportsfysioterapi",
          },
          {
            specialty_id: "4",
            specialty_name: "Ældrefysioterapi",
            specialty_name_slug: "aeldrefysioterapi",
          },
          {
            specialty_id: "2",
            specialty_name: "Børnefysioterapi",
            specialty_name_slug: "bornefysioterapi",
          },
          {
            specialty_id: "5",
            specialty_name: "Øjenfysioterapi",
            specialty_name_slug: "oejenfysioterapi",
          },
          {
            specialty_id: "3",
            specialty_name: "Zoneterapi",
            specialty_name_slug: "zoneterapi",
          },
        ],
        error: null,
      }),
    }),
  }),
}));

describe("fetchSpecialties", () => {
  it("returns specialties A–Å using the Danish locale", async () => {
    const specialties = await fetchSpecialties();
    expect(specialties.map((specialty: Specialty) => specialty.specialty_name)).toEqual([
      "Børnefysioterapi",
      "Sportsfysioterapi",
      "Zoneterapi",
      "Ældrefysioterapi",
      "Øjenfysioterapi",
      "Åndedrætsterapi",
    ]);
    expect(specialties[0]).toEqual({
      specialty_id: "2",
      specialty_name: "Børnefysioterapi",
      specialty_name_slug: "bornefysioterapi",
    });
  });

  it("handles empty result", async () => {
    // Override mock for this test
    jest
      .spyOn(require("@/app/utils/supabase/static"), "createStaticClient")
      .mockImplementationOnce(() => ({
        from: () => ({
          select: () => ({
            data: [],
            error: null,
          }),
        }),
      }));

    const specialties = await fetchSpecialties();
    expect(specialties).toHaveLength(0);
  });

  it("handles database error", async () => {
    // Override mock for this test
    jest
      .spyOn(require("@/app/utils/supabase/static"), "createStaticClient")
      .mockImplementationOnce(() => ({
        from: () => ({
          select: () => ({
            data: null,
            error: new Error("Database error"),
          }),
        }),
      }));

    await expect(fetchSpecialties()).rejects.toThrow(
      "Failed to fetch specialties"
    );
  });
});
