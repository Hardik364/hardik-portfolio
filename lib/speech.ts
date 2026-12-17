/*
 * The voice guide's voice: the browser's own speech synthesis. It is free and needs no API keys.
 * Voices differ by browser and system, so the best English one available is picked. The guide
 * speaks as Hardik, so male voices come first, Indian English ones ahead of the rest.
 *
 * Long text is spoken a sentence at a time, because Chrome cuts off an utterance after about
 * 15 seconds. Each speak() supersedes the one before it, and stopSpeech() ends whichever is running.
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

/** Sentence-sized pieces, none much longer than 200 characters. */
export function sentences(text: string) {
  const out: string[] = [];
  for (let s of text.replace(/([.!?])\s+/g, "$1\u0000").split("\u0000")) {
    s = s.trim();
    while (s.length > 200) {
      let cut = s.lastIndexOf(", ", 200);
      if (cut < 60) cut = s.lastIndexOf(" ", 200);
      if (cut < 1) break;
      out.push(s.slice(0, cut + 1).trim());
      s = s.slice(cut + 1).trim();
    }
    if (s) out.push(s);
  }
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
  for (const part of sentences(text)) {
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
    u.rate = 1.02;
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
    const noStart = setTimeout(() => {
      if (started) return;
      synth.cancel();
      finish("failed");
    }, 3000);
    // …and some never report the end of an utterance.
    const tooLong = setTimeout(() => finish("done"), 6000 + text.length * 90);
    live.add(u);
    synth.speak(u);
  });
}
