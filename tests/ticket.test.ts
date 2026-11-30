import { describe, expect, it } from "vitest";
import { amountWords, ticketDates, ticketDetails } from "../src/ticket";
import { initialState, step } from "../src/kiosk/kioskMachine";

describe("dynamic ticket fields", () => {
  it("uses the confirmed request's fare rather than artwork values", () => {
    const start = step(initialState("en"), { type: "start" }).state;
    const state = step(start, { type: "utterance", text: "two adults and one child to Ranchi general tomorrow", confidence: 1 }).state;
    const result = ticketDetails({ ...state, ticketNo: "SAMPLE-ABC123", payMethod: "upi" }, new Date("2026-11-29T12:00:00Z"));
    expect(result).toMatchObject({ fare: 1025, fareWords: "RUPEES ONE THOUSAND TWENTY FIVE ONLY", reference: "SAMPLE-ABC123", payment: "SIMULATED UPI", journeyDate: "30/11/2026" });
  });
  it("uses the Indian calendar date across midnight and a month boundary", () => {
    expect(ticketDates("tomorrow", new Date("2026-11-29T20:00:00Z"))).toEqual({ issuedDate: "30/11/2026", journeyDate: "01/12/2026", issuedTime: "01:30" });
  });
  it("keeps server-issued fields even if viewed later or the local fare differs", () => {
    const state = initialState("en");
    state.issuedTicket = { id: "BT-ABCDEFGH", sig: "signature", travelDate: "2026-12-01", issuedAt: "2026-11-30T18:31:00Z", fare: { total: 123, perAdult: 123, perChild: 60 } };
    const result = ticketDetails(state, new Date("2026-12-04T12:00:00Z"));
    expect(result).toMatchObject({ reference: "BT-ABCDEFGH", fare: 123, journeyDate: "01/12/2026", issuedDate: "01/12/2026", issuedTime: "00:01", fareWords: "RUPEES ONE HUNDRED TWENTY THREE ONLY" });
  });
  it("formats whole rupee amounts without stale sample text", () => {
    expect(amountWords(0)).toBe("zero");
    expect(amountWords(820)).toBe("eight hundred twenty");
    expect(amountWords(105000)).toBe("one lakh five thousand");
  });
});
