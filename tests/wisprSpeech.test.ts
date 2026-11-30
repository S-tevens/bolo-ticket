import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../src/api";
import { WisprListener } from "../src/speech/wisprSpeech";
vi.mock("../src/api", () => ({ api: { transcribe: vi.fn() } }));
const nodes: { port: { onmessage?: (event: { data: Float32Array }) => void } }[] = [];
const stopTrack = vi.fn();
const connect = { connect: () => connect };
const h = () => ({ onInterim: vi.fn(), onResult: vi.fn(), onError: vi.fn(), onEnd: vi.fn() });
const settle = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
beforeEach(() => {
  vi.clearAllMocks(); nodes.length = 0;
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] }) } });
  vi.stubGlobal("AudioContext", class {
    sampleRate = 48000; audioWorklet = { addModule: async () => {} }; destination = {};
    close = vi.fn().mockResolvedValue(undefined);
    createMediaStreamSource = () => connect;
    createGain = () => ({ gain: { value: 0 }, connect: () => connect });
  });
  vi.stubGlobal("AudioWorkletNode", class {
    port = {}; constructor() { nodes.push(this); } connect = () => connect;
  });
});
afterEach(() => vi.unstubAllGlobals());
async function record(listener: WisprListener, handlers = h()) {
  listener.listen("hi", handlers, vi.fn()); await settle();
  const node = nodes[nodes.length - 1];
  for (let i = 0; i < 120; i++) node.port.onmessage!({ data: new Float32Array(128) });
  for (let i = 0; i < 120; i++) node.port.onmessage!({ data: new Float32Array(128).fill(.2) });
  listener.stopListening();
  return handlers;
}
describe("Wispr request cancellation", () => {
  it("aborts a pending upload and suppresses its late result after reset", async () => {
    let resolve!: (value: { text: string }) => void;
    vi.mocked(api.transcribe).mockImplementation(() => new Promise(r => { resolve = r; }));
    const listener = new WisprListener(); const handlers = await record(listener);
    const signal = vi.mocked(api.transcribe).mock.calls[0][2]!;
    listener.abort(); expect(signal.aborted).toBe(true); expect(stopTrack).toHaveBeenCalled();
    resolve({ text: "two adults to Patna" }); await settle();
    expect(handlers.onResult).not.toHaveBeenCalled(); expect(handlers.onEnd).not.toHaveBeenCalled();
  });
  it("delivers only the current session when two requests resolve out of order", async () => {
    const pending: ((value: { text: string }) => void)[] = [];
    vi.mocked(api.transcribe).mockImplementation(() => new Promise(r => pending.push(r)));
    const listener = new WisprListener(); const old = await record(listener); const current = await record(listener);
    pending[1]({ text: "one adult to Ranchi" }); await settle();
    pending[0]({ text: "two adults to Patna" }); await settle();
    expect(old.onResult).not.toHaveBeenCalled();
    expect(current.onResult).toHaveBeenCalledWith(expect.objectContaining({ text: "one adult to Ranchi" }));
    expect(current.onEnd).toHaveBeenCalledOnce();
  });
  it("releases a microphone permission request that resolves after cancellation", async () => {
    let resolve!: (stream: MediaStream) => void;
    vi.mocked(navigator.mediaDevices.getUserMedia).mockImplementation(() => new Promise(r => { resolve = r; }));
    const listener = new WisprListener(); const handlers = h(); listener.listen("en", handlers, vi.fn()); listener.abort();
    resolve({ getTracks: () => [{ stop: stopTrack }] } as unknown as MediaStream); await settle();
    expect(stopTrack).toHaveBeenCalled(); expect(nodes).toHaveLength(0); expect(handlers.onResult).not.toHaveBeenCalled();
  });
});
