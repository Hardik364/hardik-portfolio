import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * Server-side settings for the voice guide's natural voice (app/api/voice/route.ts), Azure's text
 * to speech. Without them the guide speaks with the browser's own voice.
 */

/** The voice's name when Azure is set up, else null. */
export function naturalVoice() {
  if (!process.env.AZURE_SPEECH_KEY?.trim() || !process.env.AZURE_SPEECH_REGION?.trim()) return null;
  return process.env.AZURE_SPEECH_VOICE?.trim() || "en-IN-PrabhatNeural";
}

/**
 * Signs a sentence of an AI answer, so the voice route reads it: it reads nothing else beyond the
 * guide's script. Keyed with the Azure key, so only this server can sign.
 */
export function signLine(text: string) {
  const key = process.env.AZURE_SPEECH_KEY?.trim();
  return key ? createHmac("sha256", key).update(`voice\n${text}`).digest("base64url").slice(0, 22) : "";
}

export function signedLine(text: string, sig: string) {
  const good = signLine(text);
  return !!good && sig.length === good.length && timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}
