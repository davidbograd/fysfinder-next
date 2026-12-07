// Updated: 2026-12-07 - Empty specialty dropdown is Danish A–Å; typed queries keep match ranking.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SearchProvider } from "../SearchProvider";
import { SpecialtySearch } from "../SearchInput/SpecialtySearch";

jest.mock("@/app/utils/supabase/client", () => ({
  createClient: () => ({}),
}));

const specialties = [
  {
    specialty_id: "1",
    specialty_name: "Åndedrætsterapi",
    specialty_name_slug: "aandedraetsterapi",
  },
  {
    specialty_id: "2",
    specialty_name: "Akupunktur",
    specialty_name_slug: "akupunktur",
  },
  {
    specialty_id: "3",
    specialty_name: "Knæ",
    specialty_name_slug: "knae",
  },
  {
    specialty_id: "4",
    specialty_name: "Akut knæ",
    specialty_name_slug: "akut-knae",
  },
  {
    specialty_id: "5",
    specialty_name: "Ældrefysioterapi",
    specialty_name_slug: "aeldrefysioterapi",
  },
];

function optionNames(): string[] {
  return screen.getAllByRole("option").map(
    (option) => option.querySelector("span")?.textContent ?? ""
  );
}

describe("SpecialtySearch", () => {
  it("lists specialties A–Å when the field is empty", async () => {
    const user = userEvent.setup();
    render(
      <SearchProvider>
        <SpecialtySearch specialties={specialties} />
      </SearchProvider>
    );

    await user.click(
      screen.getByRole("combobox", { name: "Search for specialty" })
    );

    expect(optionNames()).toEqual([
      "Alle specialer",
      "Akupunktur",
      "Akut knæ",
      "Knæ",
      "Ældrefysioterapi",
      "Åndedrætsterapi",
    ]);
  });

  it("keeps match ranking while the user is typing", async () => {
    const user = userEvent.setup();
    render(
      <SearchProvider>
        <SpecialtySearch specialties={specialties} />
      </SearchProvider>
    );

    const input = screen.getByRole("combobox", { name: "Search for specialty" });
    await user.click(input);
    await user.type(input, "knæ");

    expect(optionNames()).toEqual(["Alle specialer", "Knæ", "Akut knæ"]);
  });
});
