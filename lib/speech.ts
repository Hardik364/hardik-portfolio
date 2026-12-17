/*
 * The voice guide's voice: the browser's own speech synthesis. It is free and needs no API keys.
 * Voices differ by browser and system, so the best English one available is picked. The guide
 * speaks as Hardik, so male voices come first, Indian English ones ahead of the rest.
 *
 * Text goes to the browser in pieces of whole sentences, up to about 200 characters each. Chrome's
 * Google voices fetch every piece from Google and pause half a second or more before it, so one
 * piece per sentence made them sound halting. Chrome has also been known to cut an utterance off
 * after about 15 seconds, and 200 characters stays under that. Each speak() supersedes the one
 * before it, and stopSpeech() ends whichever is running.
 */

/** Read by the voice orb (components/voice-orb.tsx) every frame, so it moves with the voice. */
export const guideSignal = {
  /** The guide panel is open. */
  active: false,
  /** A sentence is being spoken right now. */
  speaking: false,
  /** When the last word started (performance.now()), where the browser reports word boundaries. */
  word: 0,
};

export type SpeakResult = "done" | "stopped" | "failed";

export const canSpeak = () =>
  typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

let voice: SpeechSynthesisVoice | null | undefined; // undefined: not picked yet
let run = 0; // bumped by every speak() and stopSpeech(); an older run gives up
let lastCancel = 0;
// Chrome can garbage-collect an utterance mid-speech, and then never fires its `end` event.
const live = new Set<SpeechSynthesisUtterance>();

const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|junior|ralph|fred|kathy/i;

// Browsers don't say which voices are male, so their names decide (Edge, Chrome, Windows, Apple).
const MALE =
  /\b(male|guy|andrew|brian|christopher|eric|roger|steffan|davis|tony|jason|prabhat|ravi|david|mark|george|ryan|thomas|william|liam|connor|mitchell|luke|wayne|james|daniel|alex|aaron|arthur|rishi|gordon|lee|oliver)\b/i;
const FEMALE =
  /\b(female|aria|jenny|ava|emma|ana|michelle|libby|maisie|sonia|natasha|neerja|heera|clara|emily|molly|leah|luna|rosa|zira|hazel|susan|samantha|karen|moira|tessa|veena|fiona|victoria|serena|allison|nicky|kate|catherine|ellie|isla|martha)\b|^google us english/i;

function score(v: SpeechSynthesisVoice) {
  const lang = v.lang.toLowerCase().replace("_", "-");
  if (!lang.startsWith("en")) return -1;
  let s = 0;
  if (/natural|neural|premium|enhanced/i.test(v.name)) s += 50;
  if (/^google/i.test(v.name)) s += 30;
  if (MALE.test(v.name)) s += 25;
  else if (FEMALE.test(v.name)) s -= 25;
  if (lang === "en-in") s += 12;
  else if (lang === "en-us" || lang === "en-gb") s += 10;
  if (v.default) s += 3;
  if (NOVELTY.test(v.name)) s -= 40;
  return s;
}

function voices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  // Chrome loads its voice list after the page; wait for it, briefly.
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      synth.removeEventListener("voiceschanged", done);
      resolve(synth.getVoices());
    };
    const timer = setTimeout(done, 1500);
    synth.addEventListener("voiceschanged", done);
  });
}

function pick(list: SpeechSynthesisVoice[]) {
  let best: SpeechSynthesisVoice | null = null;
  let top = -1;
  for (const v of list) {
    const s = score(v);
    if (s > top) {
      top = s;
      best = v;
    }
  }
  return best;
}

/** The most text handed to the browser at once: about 13 seconds of speech. */
const PIECE = 200;

/** Where a long sentence can break, best first: a semicolon, a comma before a new clause, any comma, a space. */
const BREAKS = [/; /g, /, (?=(?:and|but|or|so|where|which|who|while|when|because|with|plus) )/g, /, /g, / /g];

/** Splits a sentence longer than PIECE at its best break nearest the middle, so each half sounds whole. */
function halves(s: string): string[] {
  if (s.length <= PIECE) return [s];
  const mid = s.length / 2;
  for (const at of BREAKS) {
    let cut = -1;
    for (const m of s.matchAll(at)) {
      const i = m.index ?? -1;
      if (i > 0 && (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid))) cut = i;
    }
    if (cut > 0) return [...halves(s.slice(0, cut + 1).trim()), ...halves(s.slice(cut + 1).trim())];
  }
  return [s];
}

/** The text in pieces of whole sentences, as many as fit in PIECE characters. */
function pieces(text: string) {
  const out: string[] = [];
  let piece = "";
  for (const sentence of text.replace(/([.!?])\s+/g, "$1\u0000").split("\u0000")) {
    for (const part of halves(sentence.trim())) {
      if (!part) continue;
      if (piece && piece.length + 1 + part.length > PIECE) {
        out.push(piece);
        piece = part;
      } else piece = piece ? `${piece} ${part}` : part;
    }
  }
  if (piece) out.push(piece);
  return out;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * iOS only lets a page speak once it has spoken inside a user gesture. Call this from the click
 * that opens the guide, before anything asynchronous.
 */
export function primeSpeech() {
  if (!canSpeak()) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  window.speechSynthesis.speak(u);
}

export function stopSpeech() {
  run++;
  guideSignal.speaking = false;
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
  lastCancel = performance.now();
}

/** Speaks `text`. "stopped" when something else took over; "failed" when the browser won't speak. */
export async function speak(text: string): Promise<SpeakResult> {
  if (!canSpeak()) return "failed";
  const mine = ++run;
  const synth = window.speechSynthesis;
  if (synth.speaking || synth.pending) {
    synth.cancel();
    lastCancel = performance.now();
  }
  // Chrome can drop an utterance queued straight after cancel().
  const since = performance.now() - lastCancel;
  if (since < 90) await wait(90 - since);
  if (voice === undefined) voice = pick(await voices());
  for (const part of pieces(text)) {
    if (mine !== run) return "stopped";
    const result = await utter(part, mine);
    if (result !== "done") return result;
  }
  return mine === run ? "done" : "stopped";
}

function utter(text: string, mine: number): Promise<SpeakResult> {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(text);
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else u.lang = "en-US";
    let started = false;
    let settled = false;
    const finish = (result: SpeakResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(noStart);
      clearTimeout(tooLong);
      live.delete(u);
      if (mine === run) guideSignal.speaking = false;
      resolve(mine === run ? result : "stopped");
    };
    u.onstart = () => {
      started = true;
      if (mine === run) guideSignal.speaking = true;
    };
    u.onboundary = (e) => {
      if (e.name === "word" && mine === run) guideSignal.word = performance.now();
    };
    u.onend = () => finish("done");
    u.onerror = (e) => finish(e.error === "interrupted" || e.error === "canceled" ? "stopped" : "failed");
    // Some browsers offer speech synthesis but have no voice to speak with: give up quietly…
    // An online voice (Chrome's Google ones) can take a few seconds to start on a cold or slow
    // connection, and giving up turns the guide's voice off for the visit, so it gets longer.
    const startBy = voice && !voice.localService ? 8000 : 3000;
    const noStart = setTimeout(() => {
      if (started) return;
      synth.cancel();
      finish("failed");
    }, startBy);
    // …and some never report the end of an utterance.
    const tooLong = setTimeout(() => finish("done"), startBy + 3000 + text.length * 90);
    live.add(u);
    synth.speak(u);
  });
}
