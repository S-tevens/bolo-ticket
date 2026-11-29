import { describe, expect, it } from "vitest";
import { bestTranscript } from "../src/nlu/alternatives";

describe("choosing among the speech engine's guesses", () => {
  it("keeps the first guess when it is already useful", () => {
    expect(bestTranscript("do log Patna", ["do log pattern", "two log Patna"])).toBe("do log Patna");
  });
  it("uses a later guess that names a station when the first doesn't", () => {
    expect(bestTranscript("pat lee put ra jana hai", ["patliputra jana hai"])).toBe("patliputra jana hai");
  });
  it("uses a later guess that has a clear yes", () => {
    expect(bestTranscript("hum", ["haan"])).toBe("haan");
  });
  it("handles a missing or empty list", () => {
    expect(bestTranscript("haan")).toBe("haan");
    expect(bestTranscript("haan", ["", "haan"])).toBe("haan");
  });
  it("does not swap for a marginal gain", () => {
    expect(bestTranscript("do bade Patna", ["do bade Patna general"])).toBe("do bade Patna");
  });
});
