import { describe, expect, it } from "vitest";
import { cleanSession } from "../server/metrics";
const valid = { id: 1, mode: "voice", lang: "hi", outcome: "confirmed", startedAt: 100, confirmedAt: 200, helperUsed: false, turns: 3, taps: 1, corrections: 1, failures: 0 };
describe("public telemetry validation", () => {
  it("keeps only bounded structured observations, with the route's session ID", () => {
    const cleaned = cleanSession({ ...valid, uid: "spoofed", arbitrary: { name: "private" }, heard: "private", order: { dest: "PPTA", adults: 1, children: 1, cls: "GEN", day: "today", notes: "private" } }, "session-1");
    expect(cleaned).toMatchObject({ uid: "session-1", turns: 3, order: { dest: "PPTA", adults: 1 } });
    expect(JSON.stringify(cleaned)).not.toContain("private");
  });
  it.each([{ turns: -1 }, { taps: 1e8 }, { lang: ["hi"] }, { outcome: "made-up" }, { confirmedAt: 99 }, { order: { dest: ["PPTA"], adults: 1, children: 0, cls: "GEN", day: "today" } }])("rejects malformed counters, times and structured fields: %j", (patch) => {
    expect(cleanSession({ ...valid, ...patch }, "session-1")).toBeNull();
  });
});
