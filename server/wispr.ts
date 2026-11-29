// Optional speech-to-text through the Wispr Flow API. The API key stays on the server; the kiosk sends
// 16 kHz mono WAV audio here and gets text back. Without WISPR_API_KEY this is simply switched off and
// the kiosk uses the browser's own speech recognition instead.
// Docs: https://api-docs.wisprflow.ai/rest_api_transcribe.md

export const WISPR_URL = "https://platform-api.wisprflow.ai/api/v1/dash/api";
const TIMEOUT_MS = 12_000;

/** Kiosk language -> ISO 639-1 code for Wispr. Bhojpuri has no code of its own, so it is heard as Hindi. */
const WISPR_LANG: Record<string, string> = { hi: "hi", bho: "hi", bn: "bn", or: "or", ta: "ta", en: "en" };

export interface Transcript {
  text: string;
  detectedLanguage?: string;
  ms?: number;
}

export class WisprError extends Error {
  // Plain field (not a constructor parameter property): Node's type stripping doesn't support those.
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Words the kiosk expects, sent as dictionary context so station names are spelled the way we match them. */
export type Vocabulary = string[];

export async function transcribe(
  apiKey: string,
  audioBase64: string,
  lang: string,
  vocabulary: Vocabulary = [],
  fetchImpl: typeof fetch = fetch,
): Promise<Transcript> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(WISPR_URL, {
      method: "POST",
      signal: controller.signal,
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        audio: audioBase64,
        language: [WISPR_LANG[lang] ?? "hi"],
        context: { app: { name: "Bolo Ticket", type: "other" }, dictionary_context: vocabulary.slice(0, 200) },
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new WisprError(`Wispr returned ${res.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`, res.status);
    }
    const data = (await res.json()) as { text?: unknown; detected_language?: unknown; total_time?: unknown };
    if (typeof data.text !== "string") throw new WisprError("Wispr response had no text", 502);
    return {
      text: data.text.trim(),
      detectedLanguage: typeof data.detected_language === "string" ? data.detected_language : undefined,
      ms: typeof data.total_time === "number" ? data.total_time : undefined,
    };
  } catch (err) {
    if (err instanceof WisprError) throw err;
    if ((err as Error).name === "AbortError") throw new WisprError("Wispr timed out", 504);
    throw new WisprError(`Could not reach Wispr: ${(err as Error).message}`, 502);
  } finally {
    clearTimeout(timer);
  }
}
