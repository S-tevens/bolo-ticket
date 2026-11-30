// Listening through the Bolo Ticket API (Wispr Flow speech-to-text). The browser records the mic,
// detects when the passenger stops talking, and sends 16 kHz WAV to /api/transcribe. The Wispr key
// stays on the server. Speaking (text-to-speech) still uses the browser.
import { api } from "../api";
import type { Lang } from "../types";
import type { ListenHandlers, RecognitionError } from "./speechService";
import { downsample, encodeWav, EndOfSpeech, rms, TARGET_RATE, toBase64 } from "./wav";

// Collects raw mic frames off the audio thread and posts them to the page.
const WORKLET = `
class Tap extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor("bolo-tap", Tap);
`;

export function canRecordAudio(): boolean {
  return typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof AudioWorkletNode !== "undefined";
}

interface Session {
  stop: (reason: "user" | "abort") => void;
}

export class WisprListener {
  private session: Session | null = null;
  private workletUrl: string | null = null;

  listen(lang: Lang, h: ListenHandlers, onTranscribeFailed: () => void) {
    this.abort();
    let finished = false;
    let cancelled = false;
    const controller = new AbortController();
    const active = () => !cancelled && this.session === session;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    const chunks: Float32Array[] = [];
    const eos = new EndOfSpeech();

    const cleanup = () => {
      stream?.getTracks().forEach((t) => t.stop());
      void ctx?.close().catch(() => {});
    };

    const fail = (err: RecognitionError) => {
      if (finished) return;
      finished = true;
      cleanup();
      this.session = null;
      h.onError(err);
      h.onEnd();
    };

    const finish = async () => {
      if (finished) return;
      finished = true;
      const rate = ctx?.sampleRate ?? 48_000;
      cleanup();
      if (!eos.heardSpeech) {
        if (active()) { this.session = null; h.onError("no-speech"); h.onEnd(); }
        return;
      }
      h.onInterim("…");
      const total = chunks.reduce((n, c) => n + c.length, 0);
      const all = new Float32Array(total);
      let offset = 0;
      for (const c of chunks) {
        all.set(c, offset);
        offset += c.length;
      }
      const audio = toBase64(encodeWav(downsample(all, rate, TARGET_RATE)));
      const result = await api.transcribe(audio, lang, controller.signal);
      if (!active()) return;
      this.session = null;
      if (!result) {
        onTranscribeFailed();
        h.onError("network");
      } else if (!result.text.trim()) {
        h.onError("no-speech");
      } else {
        // Wispr gives one best transcript and no confidence score.
        h.onResult({ text: result.text.trim(), confidence: 0, alternatives: [] });
      }
      h.onEnd();
    };

    const session: Session = {
      stop: (reason) => {
        if (reason === "user") { void finish(); return; }
        cancelled = true;
        finished = true;
        controller.abort();
        cleanup();
        if (this.session === session) this.session = null;
      },
    };
    this.session = session;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      } catch (err) {
        const name = (err as DOMException)?.name;
        return fail(name === "NotAllowedError" || name === "SecurityError" ? "not-allowed" : "other");
      }
      if (finished) return cleanup();
      try {
        ctx = new AudioContext();
        this.workletUrl ??= URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
        await ctx.audioWorklet.addModule(this.workletUrl);
        if (!active()) return cleanup();
        const source = ctx.createMediaStreamSource(stream);
        const tap = new AudioWorkletNode(ctx, "bolo-tap");
        const frameMs = (128 / ctx.sampleRate) * 1000;
        tap.port.onmessage = (e: MessageEvent<Float32Array>) => {
          if (finished) return;
          chunks.push(e.data);
          const next = eos.push(rms(e.data), frameMs);
          if (next === "end") void finish();
          else if (next === "no-speech") fail("no-speech");
        };
        // Route through a muted gain to the output: Chrome only runs nodes that are pulled by the graph.
        const mute = ctx.createGain();
        mute.gain.value = 0;
        source.connect(tap).connect(mute).connect(ctx.destination);
      } catch {
        fail("other");
      }
    })();
  }

  stopListening() {
    this.session?.stop("user");
  }

  abort() {
    this.session?.stop("abort");
  }
}
