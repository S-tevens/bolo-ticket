import { describe, expect, it } from "vitest";
import { initialState, step } from "../src/kiosk/kioskMachine";

function replay(transcripts: string[]) {
  let state = step(initialState("hi"), { type: "start" }).state;
  let clarified = false;
  for (const text of transcripts) {
    state = step(state, { type: "utterance", text, confidence: 0.95 }).state;
    clarified ||= state.pending === "which";
  }
  return {
    clarified,
    readyToConfirm: state.screen === "confirm",
    station: state.order.dest?.code,
    adults: state.order.adults,
    children: state.order.children,
    day: state.order.day,
  };
}

// Synthetic transcript pairs exercise parser recovery. They are not recognition samples.
describe("pilot transcript replay", () => {
  const expected = { readyToConfirm: true, station: "PPTA", adults: 1, children: 1, day: "tomorrow" };
  it("extracts station, counts and date from the Hindi reference transcript", () => {
    expect(replay(["दो बड़े पाटलिपुत्र आज", "नहीं एक बड़ा एक बच्चा कल"])).toMatchObject(expected);
  });
  it("recovers the same fields after an ambiguous Hindi-English transcript", () => {
    expect(replay(["do adults Patna general today", "Patliputra Junction", "nahi one adult one child tomorrow"])).toEqual({
      ...expected, clarified: true,
    });
  });
});
