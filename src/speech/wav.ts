// Audio helpers for server-side speech recognition: Wispr wants 16 kHz, mono, 16-bit PCM WAV, base64-encoded.
// Pure functions (no browser APIs), so they are unit-tested.

export const TARGET_RATE = 16_000;

/** Average-based downsampling from the microphone's rate (usually 48 kHz) to 16 kHz. */
export function downsample(input: Float32Array, fromRate: number, toRate = TARGET_RATE): Float32Array {
  if (fromRate === toRate) return input;
  if (fromRate < toRate) throw new Error("cannot upsample");
  const ratio = fromRate / toRate;
  const out = new Float32Array(Math.floor(input.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    out[i] = end > start ? sum / (end - start) : 0;
  }
  return out;
}

/** Wrap float samples (-1..1) as a 16-bit PCM mono WAV file. */
export function encodeWav(samples: Float32Array, rate = TARGET_RATE): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const ascii = (offset: number, text: string) => [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  ascii(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true); // PCM header size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  ascii(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return bytes;
}

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(binary);
}

export function rms(frame: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < frame.length; i++) sum += frame[i] * frame[i];
  return Math.sqrt(sum / Math.max(1, frame.length));
}

/**
 * Decides when an utterance starts and ends from per-frame loudness. The noise floor is learned from
 * the first frames, so it works in a quiet room and on a noisy platform.
 */
export class EndOfSpeech {
  private floor = 0;
  private calibrated = 0;
  private speaking = false;
  private silentMs = 0;
  private heardMs = 0;
  private elapsedMs = 0;

  constructor(
    private readonly opts = { calibrateMs: 300, silenceToEndMs: 900, noSpeechMs: 6000, maxMs: 12000, minSpeechMs: 250 },
  ) {}

  /** Feed one frame's loudness and duration. Returns what the recorder should do next. */
  push(level: number, frameMs: number): "continue" | "end" | "no-speech" {
    this.elapsedMs += frameMs;
    if (this.calibrated < this.opts.calibrateMs) {
      this.floor = this.calibrated === 0 ? level : this.floor * 0.8 + level * 0.2;
      this.calibrated += frameMs;
      return "continue";
    }
    const threshold = Math.max(0.012, this.floor * 2.5);
    if (level > threshold) {
      this.speaking = true;
      this.heardMs += frameMs;
      this.silentMs = 0;
    } else if (this.speaking) {
      this.silentMs += frameMs;
    } else {
      this.floor = this.floor * 0.95 + level * 0.05; // keep tracking background noise until speech starts
    }
    if (this.elapsedMs >= this.opts.maxMs) return this.heardMs >= this.opts.minSpeechMs ? "end" : "no-speech";
    if (this.speaking && this.silentMs >= this.opts.silenceToEndMs) return this.heardMs >= this.opts.minSpeechMs ? "end" : "no-speech";
    if (!this.speaking && this.elapsedMs >= this.opts.noSpeechMs) return "no-speech";
    return "continue";
  }

  get heardSpeech() {
    return this.heardMs >= this.opts.minSpeechMs;
  }
}
