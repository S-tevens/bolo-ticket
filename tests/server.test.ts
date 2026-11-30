import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createApp } from "../server/app.ts";
import { openDb, ticketSecret } from "../server/db.ts";
import { travelDate } from "../server/tickets.ts";
import { WISPR_URL } from "../server/wispr.ts";
import { fareFor } from "../src/domain";
import { byCode } from "../src/nlu/stationMatcher";

interface Started {
  server: Server;
  base: string;
}

async function start(wisprKey?: string, fetchImpl?: typeof fetch): Promise<Started> {
  const db = openDb(":memory:");
  const server = createServer(createApp({ db, secret: ticketSecret(db), wisprKey, fetchImpl }));
  await new Promise<void>((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  return { server, base: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}

const json = (body: unknown) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const goodTicket = { dest: "PPTA", adults: 2, children: 1, day: "tomorrow", payMethod: "upi", lang: "hi" };

describe("API without Wispr", () => {
  let s: Started;
  beforeAll(async () => (s = await start()));
  afterAll(() => s?.server.close());

  it("reports health and that Wispr is off", async () => {
    expect(await (await fetch(`${s.base}/api/health`)).json()).toMatchObject({ ok: true, wispr: false, db: "ok" });
    expect(await (await fetch(`${s.base}/api/config`)).json()).toEqual({ wispr: false });
  });

  it("refuses transcription when no key is configured", async () => {
    const res = await fetch(`${s.base}/api/transcribe`, json({ audio: "x".repeat(200), lang: "hi" }));
    expect(res.status).toBe(503);
  });

  it("issues a ticket with the same fare the kiosk shows", async () => {
    const res = await fetch(`${s.base}/api/tickets`, json(goodTicket));
    expect(res.status).toBe(201);
    const t = await res.json();
    const kioskFare = fareFor({ dest: byCode("PPTA"), adults: 2, children: 1, cls: "GEN", day: "tomorrow" });
    expect(t.fare.total).toBe(kioskFare.total);
    expect(t.id).toMatch(/^BT-[A-Z2-9]{8}$/);
    expect(t.travelDate).toBe(travelDate("tomorrow"));
    expect(t.sig).toHaveLength(16);
  });

  it("issues and verifies a ticket for an imported station", async () => {
    const issue = await fetch(`${s.base}/api/tickets`, json({ ...goodTicket, dest: "AII" }));
    expect(issue.status).toBe(201);
    const ticket = await issue.json();
    const check = await fetch(`${s.base}/api/tickets/${ticket.id}?s=${ticket.sig}`);
    expect(await check.json()).toMatchObject({ status: "valid", ticket: { dest: { code: "AII" } } });
  });

  it.each([
    [{ ...goodTicket, dest: "XXX" }, "unknown destination"],
    [{ ...goodTicket, dest: "MAS" }, "unknown destination"],
    [{ ...goodTicket, adults: 0, children: 2 }, "at least one adult"],
    [{ ...goodTicket, adults: 9, children: 1 }, "between 1 and 9"],
    [{ ...goodTicket, adults: 1.5 }, "whole numbers"],
    [{ ...goodTicket, cls: "SL" }, "only General"],
    [{ ...goodTicket, payMethod: "card" }, "payMethod"],
  ])("rejects bad input %#", async (body, reason) => {
    const res = await fetch(`${s.base}/api/tickets`, json(body));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain(reason);
  });

  it("verifies a genuine ticket and rejects a tampered or unknown one", async () => {
    const t = await (await fetch(`${s.base}/api/tickets`, json(goodTicket))).json();
    const ok = await fetch(`${s.base}/api/tickets/${t.id}?s=${t.sig}`);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ status: "valid", ticket: { id: t.id, adults: 2, children: 1, dest: { code: "PPTA" } } });

    const forged = await fetch(`${s.base}/api/tickets/${t.id}?s=AAAAAAAAAAAAAAAA`);
    expect(forged.status).toBe(404);
    expect(await forged.json()).toEqual({ status: "invalid", reason: "bad-signature" });

    const missing = await fetch(`${s.base}/api/tickets/BT-NOTREAL1?s=${t.sig}`);
    expect(await missing.json()).toEqual({ status: "invalid", reason: "not-found" });
  });

  it("stores session metrics without any free text", async () => {
    const put = await fetch(`${s.base}/api/metrics/sessions/s-1`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: 1, mode: "voice", lang: "hi", outcome: "in-progress", startedAt: 100, helperUsed: false, turns: 3, taps: 1, corrections: 0, failures: 0, heard: "do log patna", text: "secret", unexpected: { private: "secret" } }),
    });
    expect(put.status).toBe(204);
    const list = await (await fetch(`${s.base}/api/metrics/sessions`)).json();
    expect(list).toEqual([expect.objectContaining({ uid: "s-1", turns: 3 })]);
    expect(JSON.stringify(list)).not.toContain("secret");
    expect(JSON.stringify(list)).not.toContain("do log patna");
    expect((await fetch(`${s.base}/api/metrics/sessions`, { method: "DELETE" })).status).toBe(405);
    expect(await (await fetch(`${s.base}/api/metrics/sessions`)).json()).toHaveLength(1);
  });

  it("returns JSON errors for bad requests", async () => {
    expect((await fetch(`${s.base}/api/nope`)).status).toBe(404);
    const bad = await fetch(`${s.base}/api/tickets`, { method: "POST", body: "{not json" });
    expect(bad.status).toBe(400);
  });
});

describe("API with Wispr (mocked)", () => {
  const calls: { url: string; init: RequestInit }[] = [];
  let reply: () => Response = () => new Response(JSON.stringify({ text: " do log patliputra ", detected_language: "hi", total_time: 410 }));
  const fakeFetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return reply();
  }) as unknown as typeof fetch;
  let s: Started;
  beforeAll(async () => (s = await start("fl-test-key", fakeFetch)));
  afterAll(() => s?.server.close());

  it("forwards audio with the key, the language and station vocabulary", async () => {
    const res = await fetch(`${s.base}/api/transcribe`, json({ audio: "UklGR".padEnd(400, "A"), lang: "bho" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ text: "do log patliputra", detectedLanguage: "hi", ms: 410 });
    const { url, init } = calls[0];
    expect(url).toBe(WISPR_URL);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer fl-test-key");
    const sent = JSON.parse(String(init.body));
    expect(sent.language).toEqual(["hi"]); // Bhojpuri is heard as Hindi
    expect(sent.context.dictionary_context).toContain("Patliputra Junction");
  });

  it("hides upstream failures behind a short error, never the key", async () => {
    reply = () => new Response('{"detail":"Unauthorized"}', { status: 401 });
    const res = await fetch(`${s.base}/api/transcribe`, json({ audio: "UklGR".padEnd(400, "A"), lang: "hi" }));
    expect(res.status).toBe(502);
    const body = await res.text();
    expect(body).toContain("speech service unavailable");
    expect(body).not.toContain("fl-test-key");
  });
});
