import { describe, expect, it } from "vitest";
import { downsample, encodeWav, EndOfSpeech, rms, toBase64 } from "../src/speech/wav";

describe("WAV encoding for server speech", () => {
  it("downsamples 48 kHz to 16 kHz", () => {
    const input = new Float32Array(48_000).fill(0.5);
    const out = downsample(input, 48_000);
    expect(out.length).toBe(16_000);
    expect(out[100]).toBeCloseTo(0.5);
  });

  it("writes a valid 16-bit mono 16 kHz WAV header", () => {
    const wav = encodeWav(new Float32Array([0, 1, -1, 0.5]));
    const view = new DataView(wav.buffer);
    const tag = (o: number) => String.fromCharCode(...wav.subarray(o, o + 4));
    expect(tag(0)).toBe("RIFF");
    expect(tag(8)).toBe("WAVE");
    expect(view.getUint16(22, true)).toBe(1); // mono
    expect(view.getUint32(24, true)).toBe(16_000);
    expect(view.getUint16(34, true)).toBe(16); // bits
    expect(view.getUint32(40, true)).toBe(8); // 4 samples x 2 bytes
    expect(view.getInt16(46, true)).toBe(32767);
    expect(view.getInt16(48, true)).toBe(-32768);
    expect(wav.length).toBe(52);
  });

  it("base64-encodes large buffers without overflowing the call stack", () => {
    const big = new Uint8Array(200_000).fill(65);
    expect(toBase64(big)).toBe(Buffer.from(big).toString("base64"));
  });

  it("measures loudness", () => {
    expect(rms(new Float32Array([0.5, -0.5]))).toBeCloseTo(0.5);
  });
});

describe("end-of-speech detection", () => {
  const FRAME = 20;
  const feed = (eos: EndOfSpeech, level: number, ms: number) => {
    let r: ReturnType<EndOfSpeech["push"]> = "continue";
    for (let t = 0; t < ms && r === "continue"; t += FRAME) r = eos.push(level, FRAME);
    return r;
  };

  it("ends after a pause that follows speech", () => {
    const eos = new EndOfSpeech();
    expect(feed(eos, 0.005, 300)).toBe("continue"); // calibrate on room noise
    expect(feed(eos, 0.2, 800)).toBe("continue"); // speaking
    expect(feed(eos, 0.005, 1000)).toBe("end");
    expect(eos.heardSpeech).toBe(true);
  });

  it("reports no speech when nobody talks", () => {
    const eos = new EndOfSpeech();
    expect(feed(eos, 0.005, 7000)).toBe("no-speech");
  });

  it("ignores a short click", () => {
    const eos = new EndOfSpeech();
    feed(eos, 0.005, 300);
    feed(eos, 0.3, 60);
    expect(feed(eos, 0.005, 2000)).toBe("no-speech");
  });

  it("adapts to a noisy platform", () => {
    const eos = new EndOfSpeech();
    expect(feed(eos, 0.05, 300)).toBe("continue"); // loud background
    expect(feed(eos, 0.06, 2000)).toBe("continue"); // background, not speech
    expect(feed(eos, 0.4, 600)).toBe("continue"); // voice over the noise
    expect(feed(eos, 0.05, 1000)).toBe("end");
  });

  it("stops at the maximum length", () => {
    const eos = new EndOfSpeech();
    feed(eos, 0.005, 300);
    expect(feed(eos, 0.3, 13_000)).toBe("end");
  });
});
