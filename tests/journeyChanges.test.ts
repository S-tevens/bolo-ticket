import { describe, expect, it } from "vitest";
import { changedJourneyFields } from "../src/kiosk/journeyChanges";
import { ORIGIN } from "../src/nlu/stationMatcher";
import { initialState, step } from "../src/kiosk/kioskMachine";

describe("visible journey corrections", () => {
  it("does not announce the first completed request as a correction", () => {
    const start = step(initialState("en"), { type: "start" }).state;
    const next = step(start, { type: "utterance", text: "two adults to Ranchi general today", confidence: 1 }).state;
    expect(changedJourneyFields(start.order, next.order)).toEqual([]);
  });
  it("highlights only passengers when a real correction keeps the destination", () => {
    const start = step(initialState("en"), { type: "start" }).state;
    const before = step(start, { type: "utterance", text: "two adults to Ranchi general today", confidence: 1 }).state;
    const after = step(before, { type: "utterance", text: "no, three adults", confidence: 1 }).state;
    expect(changedJourneyFields(before.order, after.order)).toEqual(["people"]);
    expect(after.order.dest?.code).toBe(before.order.dest?.code);
  });
  it("recognizes a date correction without treating a cloned order as a change", () => {
    const order = { ...initialState().order, dest: ORIGIN };
    expect(changedJourneyFields(order, { ...order })).toEqual([]);
    expect(changedJourneyFields(order, { ...order, day: "tomorrow" })).toEqual(["when"]);
  });
});
