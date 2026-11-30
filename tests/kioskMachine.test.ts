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
    expect(r6.state.ticketNo).toMatch(/^SAMPLE-/);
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

describe("hands-free listening and repeat", () => {
  it("asks to listen after a question, but not on payment, ticket or pause", () => {
    let s = initialState("hi");
    let r = step(s, { type: "start" });
    expect(r.listen).toBe(true);
    r = step(r.state, say("Do log Patliputra, do bade"));
    expect(r.state.screen).toBe("confirm");
    expect(r.listen).toBe(true);
    r = step(r.state, say("haan"));
    expect(r.state.screen).toBe("payment");
    expect(r.listen).toBe(false);
    r = step(r.state, { type: "paid" });
    expect(r.listen).toBe(false);
    s = step(step(initialState("hi"), { type: "start" }).state, say("ruko")).state;
    expect(s.paused).toBe(true);
    expect(step(initialState("hi"), { type: "cancel" }).listen).toBe(false);
  });

  it("'kya bola?' repeats the pending question without changing the order", () => {
    const r1 = run([{ type: "start" }, say("Do log Patna")]);
    const r2 = run([say("kya bola?")], r1.state);
    expect(r2.state.pending).toBe("which");
    expect(r2.state.order).toEqual(r1.state.order);
    expect(r2.said[0].join(" ")).toBe(r1.said[1].join(" "));
    expect(r2.metrics).not.toContain("failure");
  });

  it("'phir se boliye' repeats the read-back instead of restarting", () => {
    const r1 = run([{ type: "start" }, say("Do log Patliputra, do bade")]);
    const r2 = run([say("phir se boliye")], r1.state);
    expect(r2.state.screen).toBe("confirm");
    expect(r2.metrics).not.toContain("cancelled");
  });
});

describe("picking between two similar stations", () => {
  const askPatna = () => run([{ type: "start" }, say("do bade patna aaj general")]).state;

  it.each([
    ["patna juction", "PNBE"], // typo, or a misheard word
    ["patna jnction", "PNBE"],
    ["Patna Jn", "PNBE"],
    ["patliputr jn", "PPTA"],
    ["Patliputra Junction", "PPTA"],
  ])("'%s' picks %s", (text, code) => {
    const s = askPatna();
    expect(s.pending).toBe("which");
    const r = run([say(text)], s);
    expect(r.state.order.dest?.code).toBe(code);
    expect(r.state.pending).not.toBe("which");
  });

  it("still asks when the answer fits both ('junction')", () => {
    const r = run([say("junction")], askPatna());
    expect(r.state.order.dest).toBeUndefined();
    expect(r.state.pending).toBe("which");
  });
});

describe("silence reminder", () => {
  it("repeats the open question instead of replacing it", () => {
    const s = run([{ type: "start" }, say("do bade patna aaj general")]).state;
    const r = step(s, { type: "silence" });
    expect(r.state.pending).toBe("which");
    expect(r.state.kioskLine).toContain(s.kioskLine);
    expect(r.state.silencePrompted).toBe(true);
  });
});

describe("ticket issue", () => {
  const atPayment = () => run([{ type: "start" }, say("do bade Patliputra"), say("haan")]).state;

  it("uses the API's booking ID and signature when given", () => {
    const s = atPayment();
    expect(s.screen).toBe("payment");
    const r = step(s, { type: "paid", ticket: { id: "BT-ABCDEFGH", sig: "sig123", travelDate: "2026-12-01", issuedAt: "2026-11-30T18:00:00Z", fare: { total: 100, perAdult: 50, perChild: 25 } } });
    expect(r.state.screen).toBe("ticket");
    expect(r.state.ticketNo).toBe("BT-ABCDEFGH");
    expect(r.state.ticketSig).toBe("sig123");
    expect(r.state.issuedTicket?.fare.total).toBe(100);
  });

  it("falls back to an offline demo number without the API", () => {
    const r = step(atPayment(), { type: "paid" });
    expect(r.state.ticketNo).toMatch(/^SAMPLE-/);
    expect(r.state.ticketSig).toBeNull();
  });
});

it("supports the exact English journey and correction in the walkthrough", () => {
  const first = run([{ type: "start" }, say("Two adults to Patna, General, today.")], initialState("en"));
  expect(first.state.pending).toBe("which");
  const revised = run([say("Patliputra Junction."), say("Actually, one adult and one child, tomorrow.")], first.state);
  expect(revised.state.screen).toBe("confirm");
  expect(revised.state.order).toMatchObject({ dest: { code: "PPTA" }, adults: 1, children: 1, day: "tomorrow" });
  expect(revised.metrics).toContain("correction");
});
