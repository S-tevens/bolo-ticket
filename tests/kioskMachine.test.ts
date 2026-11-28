import { describe, expect, it } from "vitest";
import { initialState, step, type KioskEvent, type KioskState } from "../src/kiosk/kioskMachine";

function run(events: KioskEvent[], start: KioskState = initialState("hi")) {
  let state = start;
  const said: string[][] = [];
  const metrics: string[] = [];
  for (const e of events) {
    const r = step(state, e);
    state = r.state;
    said.push(r.say);
    metrics.push(...r.metrics);
  }
  return { state, said, metrics };
}

const say = (text: string, confidence = 0.9): KioskEvent => ({ type: "utterance", text, confidence });

describe("the demo script: Do log Patna -> pick station -> change to three -> pay -> ticket", () => {
  it("runs end to end", () => {
    const r1 = run([{ type: "start" }, say("Do log Patna, general, aaj raat")]);
    expect(r1.state.pending).toBe("which");
    expect(r1.state.choices.sort()).toEqual(["PNBE", "PPTA"]);
    expect(r1.state.order.total).toBe(2);

    const r2 = run([say("Patliputra")], r1.state);
    expect(r2.state.order.dest?.code).toBe("PPTA");
    expect(r2.state.pending).toBe("split");

    const r3 = run([say("do bade")], r2.state);
    expect(r3.state.screen).toBe("confirm");
    expect(r3.state.order.adults).toBe(2);
    expect(r3.state.order.children).toBe(0);

    const r4 = run([say("Nahi, teen log")], r3.state);
    expect(r4.metrics).toContain("correction");
    expect(r4.state.order.total).toBe(3);
    expect(r4.state.order.dest?.code).toBe("PPTA"); // rest of the request is kept
    expect(r4.state.pending).toBe("split");

    const r5 = run([say("do bade ek bachcha")], r4.state);
    expect(r5.state.screen).toBe("confirm");
    expect(r5.state.order.adults).toBe(2);
    expect(r5.state.order.children).toBe(1);

    const r6 = run([say("haan"), { type: "choosePay", method: "upi" }, { type: "paid" }], r5.state);
    expect(r6.state.screen).toBe("ticket");
    expect(r6.state.ticketNo).toMatch(/^DEMO-/);
    expect(r6.metrics).toEqual(expect.arrayContaining(["confirmed", "ticket"]));

    const r7 = run([say("Platform kahan hai?")], r6.state);
    expect(r7.state.helpAnswer).toMatch(/4/); // Sample Ganga Express, platform 4
  });
});

describe("failure handling", () => {
  it("two unclear attempts show common destination cards", () => {
    const r = run([{ type: "start" }, say("hmm", 0.3), say("aaa", 0.2)]);
    expect(r.metrics.filter((m) => m === "failure")).toHaveLength(2);
    expect(r.state.choiceReason).toBe("fallback");
    expect(r.state.choices.length).toBeGreaterThan(3);
  });

  it("silence prompts once, then resets", () => {
    const r1 = run([{ type: "start" }, { type: "silence" }]);
    expect(r1.state.silencePrompted).toBe(true);
    expect(r1.state.screen).toBe("order");
    const r2 = run([{ type: "silence" }], r1.state);
    expect(r2.state.screen).toBe("welcome");
  });

  it("cancel by voice resets", () => {
    const r = run([{ type: "start" }, say("Do log Howrah"), say("band karo")]);
    expect(r.state.screen).toBe("welcome");
    expect(r.metrics).toContain("cancelled");
  });

  it("switches language mid-way and repeats the question in that language", () => {
    const r = run([{ type: "start" }, say("Tamil mein bolo")]);
    expect(r.state.lang).toBe("ta");
    expect(r.said[1].join(" ")).toMatch(/தமிழ/);
  });

  it("follows the passenger's language automatically", () => {
    const r = run([{ type: "start" }, say("দুই জন হাওড়া যাব")]);
    expect(r.state.lang).toBe("bn");
    expect(r.state.order.dest?.code).toBe("HWH");
  });
});
