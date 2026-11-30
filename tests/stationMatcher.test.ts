import { describe, expect, it } from "vitest";
import { decideStation, matchStations } from "../src/nlu/stationMatcher";

const top = (text: string) => matchStations(text, { excludeOrigin: true })[0]?.station.code;

describe("station matching — one record, many spellings", () => {
  it.each([
    ["Patna Junction", "PNBE"],
    ["पटना जंक्शन", "PNBE"],
    ["PNBE", "PNBE"],
    ["p n b e", "PNBE"],
    ["Patliputra", "PPTA"],
    ["पाटलिपुत्र", "PPTA"],
    ["Muzzafarpur", "MFP"],
    ["Bhubaneshwar", "BBS"],
    ["ভুবনেশ্বর", "BBS"],
    ["Arrah", "ARA"],
    ["Banaras", "BSB"],
    ["Chapra", "CPR"],
    ["மதுரை", "MDU"],
  ])("%s -> %s", (text, code) => {
    expect(top(text)).toBe(code);
  });

  it("accent / mishearing still lands close", () => {
    expect(top("Patana jankshan")).toBe("PNBE");
    expect(top("Darbanga")).toBe("DBG");
  });

  it("does not offer the origin station as a destination", () => {
    expect(top("Chennai")).toBeUndefined();
  });
});

describe("decideStation", () => {
  it("'Patna' alone is ambiguous between Patna Junction and Patliputra", () => {
    const d = decideStation(matchStations("Patna", { excludeOrigin: true }));
    expect(d.kind).toBe("choose");
    if (d.kind === "choose") {
      expect(d.reason).toBe("ambiguous");
      expect(d.options.map((s) => s.code).sort()).toEqual(["PNBE", "PPTA"]);
    }
  });

  it("'Kolkata' asks Howrah or Sealdah", () => {
    const d = decideStation(matchStations("Kolkata", { excludeOrigin: true }));
    expect(d.kind).toBe("choose");
  });

  it("'Patna Junction' is certain", () => {
    const d = decideStation(matchStations("Patna Junction", { excludeOrigin: true }));
    expect(d.kind).toBe("sure");
  });

  it("nothing heard", () => {
    expect(decideStation(matchStations("hello", { excludeOrigin: true })).kind).toBe("none");
  });
});

it.each([
  ["two adults to New Delhi", "NDLS"],
  ["Mumbai CSMT", "CSMT"],
  ["विजयवाड़ा", "BZA"],
])("matches the new destination in %s", (text, code) => {
  expect(matchStations(text, { excludeOrigin: true })[0]?.station.code).toBe(code);
});

it.each(["two adults to Ajmer JN", "a i i"])("finds imported Ajmer from %s", (text) => {
  expect(matchStations(text, { excludeOrigin: true })[0]?.station.code).toBe("AII");
});

it.each(["two adults to Ajmr", "two adults to Ajmre"])("automatically resolves imported Ajmer from %s", (text) => {
  expect(decideStation(matchStations(text, { excludeOrigin: true }))).toMatchObject({
    kind: "sure", station: { code: "AII" },
  });
});
