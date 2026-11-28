import { describe, expect, it } from "vitest";
import { parse } from "../src/nlu/parser";

describe("parse — the requests from the brief", () => {
  it("Do log Patna, general, aaj raat", () => {
    const p = parse("Do log Patna, general, aaj raat");
    expect(p.total).toBe(2);
    expect(p.adults).toBeUndefined();
    expect(p.cls).toBe("GEN");
    expect(p.day).toBe("today");
    expect(p.timePref).toBe("tonight");
    expect(p.detectedLang).toBe("hi");
    const codes = p.destinations.map((d) => d.station.code);
    expect(codes).toContain("PNBE");
    expect(codes).toContain("PPTA");
  });

  it("Do ticket Howrah ke liye, general (code-mixed)", () => {
    const p = parse("Do ticket Howrah ke liye, general");
    expect(p.total).toBe(2);
    expect(p.destinations[0].station.code).toBe("HWH");
    expect(p.detectedLang).toBe("hi");
  });

  it("Nahi, teen log — a correction keeps the 'no' and the new count", () => {
    const p = parse("Nahi, teen log");
    expect(p.no).toBe(true);
    expect(p.total).toBe(3);
    expect(p.destinations).toHaveLength(0);
  });

  it("adult/child breakdown", () => {
    const p = parse("do bade ek bachcha");
    expect(p.adults).toBe(2);
    expect(p.children).toBe(1);
    expect(p.total).toBe(3);
  });

  it("all adults", () => {
    expect(parse("sab bade").allAdults).toBe(true);
    expect(parse("koi bachcha nahi").allAdults).toBe(true);
  });
});

describe("parse — other languages and scripts", () => {
  it("Devanagari Hindi", () => {
    const p = parse("दो लोग पटना जाना है");
    expect(p.total).toBe(2);
    expect(p.detectedLang).toBe("hi");
    expect(p.destinations.map((d) => d.station.code)).toContain("PNBE");
  });

  it("Bhojpuri in Devanagari", () => {
    expect(parse("हमरा के दू टिकट छपरा जाए के बा").detectedLang).toBe("bho");
  });

  it("Bengali script with number word", () => {
    const p = parse("দুই জন হাওড়া যাব");
    expect(p.detectedLang).toBe("bn");
    expect(p.total).toBe(2);
    expect(p.destinations[0].station.code).toBe("HWH");
  });

  it("Odia script", () => {
    const p = parse("ତିନି ଜଣ ଭୁବନେଶ୍ୱର");
    expect(p.detectedLang).toBe("or");
    expect(p.total).toBe(3);
    expect(p.destinations[0].station.code).toBe("BBS");
  });

  it("Tamil script", () => {
    const p = parse("மூன்று பேர் பாட்னா");
    expect(p.detectedLang).toBe("ta");
    expect(p.total).toBe(3);
  });

  it("romanised Tamil numbers", () => {
    expect(parse("rendu ticket Bhubaneswar venum").total).toBe(2);
  });

  it("English", () => {
    const p = parse("two tickets to Ranchi tomorrow morning please");
    expect(p.total).toBe(2);
    expect(p.day).toBe("tomorrow");
    expect(p.timePref).toBe("morning");
    expect(p.detectedLang).toBe("en");
    expect(p.destinations[0].station.code).toBe("RNC");
  });
});

describe("parse — intents", () => {
  it("language switch", () => {
    expect(parse("Tamil mein bolo").switchLang).toBe("ta");
    expect(parse("বাংলা").switchLang).toBe("bn");
  });
  it("cancel / pause / restart", () => {
    expect(parse("band karo").cancel).toBe(true);
    expect(parse("ruko").pause).toBe(true);
    expect(parse("phir se shuru").restart).toBe(true);
  });
  it("help questions", () => {
    expect(parse("Platform kahan hai?").helpTopic).toBe("platform");
    expect(parse("Toilet kahan hai?").helpTopic).toBe("toilet");
    expect(parse("ATM kahan hai?").helpTopic).toBe("unknown");
  });
});

describe("parse — repeat requests", () => {
  it.each(["kya bola", "dobara boliye", "phir se bolo", "আবার বলুন", "say that again", "மீண்டும் சொல்லுங்க"])("%s", (text) => {
    expect(parse(text).repeat).toBe(true);
  });
  it("'phir se' alone still means start again", () => {
    const p = parse("phir se");
    expect(p.restart).toBe(true);
    expect(p.repeat).toBe(false);
  });
});
