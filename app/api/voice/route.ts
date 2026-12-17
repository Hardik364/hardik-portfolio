import { naturalVoice, signedLine } from "@/lib/natural-voice";
import { scriptLines } from "@/lib/voice-guide";

/*
 * The voice guide's natural voice (lib/speech.ts): one spoken sentence in, an MP3 out, from Azure's
 * text to speech. Browsers and Vercel's CDN keep each recording for a year, so a scripted sentence
 * is made about once. To keep the free quota for visitors, it reads only sentences from the guide's
 * script (lib/voice-guide.ts) and AI answers that app/api/guide has signed.
 *
 *   AZURE_SPEECH_KEY     required. Key 1 of an Azure Speech resource on the Free (F0) tier.
 *   AZURE_SPEECH_REGION  required. The resource's region, such as "centralindia".
 *   AZURE_SPEECH_VOICE   optional. Default "en-IN-PrabhatNeural", a male Indian English voice.
 *   AZURE_SPEECH_URL     optional, for tests: another text-to-speech endpoint.
 */

export const maxDuration = 20;

const MAX_TEXT = 400;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 150; // recordings made, not served from a cache: a full tour is about 25
const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  const blocked = recent.length >= MAX_PER_WINDOW;
  if (!blocked) recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  }
  return blocked;
}

let script: Set<string> | null = null;
const scripted = (text: string) => (script ??= new Set(scriptLines())).has(text);

const fail = (error: string, status: number) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

const xml = (s: string) =>
  s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c] ?? c);

export async function GET(req: Request) {
  const voice = naturalVoice();
  const key = process.env.AZURE_SPEECH_KEY?.trim();
  const region = process.env.AZURE_SPEECH_REGION?.trim();
  if (!voice || !key || !region) return fail("not-configured", 503);

  const params = new URL(req.url).searchParams;
  const text = params.get("t") ?? "";
  const sig = params.get("s") ?? "";
  // A page from before the voice changed: its recordings would be cached under the old voice's URLs.
  if (params.get("v") !== voice) return fail("other-voice", 400);
  if (!text.trim() || text.length > MAX_TEXT) return fail("invalid", 400);
  if (!scripted(text) && !(sig && signedLine(text, sig))) return fail("not-allowed", 403);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  if (limited(ip)) return fail("rate-limited", 429);

  const lang = voice.split("-").slice(0, 2).join("-");
  let res: Response;
  try {
    res = await fetch(process.env.AZURE_SPEECH_URL || `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
        "User-Agent": "portfolio-voice-guide",
      },
      body: `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${lang}"><voice name="${xml(voice)}">${xml(text)}</voice></speak>`,
      signal: AbortSignal.timeout(10_000),
    });
  } catch (err) {
    console.error("voice: could not reach Azure", err);
    return fail("tts-failed", 502);
  }
  // Over the free tier's limits for now: the guide speaks with the browser's voice instead.
  if (res.status === 429) return fail("busy", 503);
  if (!res.ok) {
    console.error("voice: Azure answered", res.status, (await res.text().catch(() => "")).slice(0, 300));
    return fail("tts-failed", 502);
  }
  return new Response(await res.arrayBuffer(), {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
