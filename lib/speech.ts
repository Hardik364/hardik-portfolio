/*
 * The voice guide's voice. When the site has a natural voice (Azure's, through app/api/voice), each
 * sentence is fetched as a recording and played with Web Audio, the next one loading while one
 * plays, and the orb follows its loudness. Otherwise, or whenever a recording can't be had, the
 * browser's own speech synthesis speaks. It is free and needs no keys; its best English voice is
 * picked, male first (the guide speaks as Hardik), Indian English ahead of the rest.
 *
 * Text is spoken a sentence at a time (see `sentences`): Chrome cuts off a long utterance after
 * about 15 seconds. Each speak() supersedes the one before it, and stopSpeech() ends whichever is
 * running.
 */
import { sentences } from "./voice-guide";

/** Read by the voice orb (components/voice-orb.tsx) every frame, so it moves with the voice. */
export const guideSignal = {
  /** The guide panel is open. */
  active: false,
  /** A sentence is being spoken right now. */
  speaking: false,
  /** When the last word started (performance.now()), where the browser reports word boundaries. */
  word: 0,
  /** How loud the voice is right now, 0 to 1, while a recording plays; null when it can't be measured. */
  loudness: null as null | (() => number),
};

export type SpeakResult = "done" | "stopped" | "failed";

const browserSpeech = () =>
  typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

type AudioCtor = typeof AudioContext;
const audioCtor = (): AudioCtor | null =>
  typeof window === "undefined"
    ? null
    : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext ?? null);

/** The natural voice's name when the site has one (from the server), else null. */
let natural: string | null = null;
export function setNaturalVoice(voice: string | null) {
  natural = voice;
}

export const canSpeak = () => browserSpeech() || (!!natural && !!audioCtor());

let run = 0; // bumped by every speak() and stopSpeech(); an older run gives up
let lastCancel = 0;

/* ───────────────────────── the natural voice ───────────────────────── */

let ctx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let samples: Float32Array<ArrayBuffer> | null = null;
let playing: AudioBufferSourceNode | null = null;
let loading: AbortController | null = null;
let naturalDownUntil = 0; // after a failed recording, the browser voice speaks for a while

function audio() {
  if (ctx) return ctx;
  const Ctor = audioCtor();
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    return null;
  }
  analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  samples = new Float32Array(analyser.fftSize);
  analyser.connect(ctx.destination);
  return ctx;
}

function loudness() {
  if (!analyser || !samples) return 0;
  analyser.getFloatTimeDomainData(samples);
  let sum = 0;
  for (const v of samples) sum += v * v;
  return Math.min(1, Math.sqrt(sum / samples.length) * 5);
}

function recording(text: string, sig: string | undefined, signal: AbortSignal) {
  const query = new URLSearchParams({ v: natural ?? "", t: text });
  if (sig) query.set("s", sig);
  const p = fetch(`/api/voice?${query}`, { signal })
    .then((res) => {
      if (!res.ok) throw new Error(`voice ${res.status}`);
      return res.arrayBuffer();
    })
    .then((data) => ctx!.decodeAudioData(data));
  p.catch(() => {}); // awaited later, or abandoned when speech stops
  return p;
}

function play(buffer: AudioBuffer, mine: number): Promise<SpeakResult> {
  return new Promise((resolve) => {
    const src = ctx!.createBufferSource();
    src.buffer = buffer;
    src.connect(analyser!);
    playing = src;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      if (playing === src) playing = null;
      if (mine === run) {
        guideSignal.speaking = false;
        guideSignal.loudness = null;
      }
      resolve(mine === run ? "done" : "stopped");
    };
    src.onended = finish;
    // A suspended context (a locked phone) never ends the sound: don't wait on it forever.
    const guard = setTimeout(finish, buffer.duration * 1000 + 3000);
    guideSignal.speaking = true;
    guideSignal.loudness = loudness;
    src.start();
  });
}

/** "unavailable" when nothing was said and the browser voice should say it instead. */
async function speakNatural(parts: string[], sigs: string[] | undefined, mine: number): Promise<SpeakResult | "unavailable"> {
  const c = audio();
  if (!c) return "unavailable";
  const state = () => c.state as string;
  if (state() !== "running") await c.resume().catch(() => {});
  if (state() !== "running") return "unavailable";
  const controller = new AbortController();
  loading = controller;
  let next = recording(parts[0], sigs?.[0], controller.signal);
  for (let i = 0; i < parts.length; i++) {
    let buffer: AudioBuffer;
    try {
      buffer = await next;
    } catch {
      if (mine !== run) return "stopped";
      naturalDownUntil = Date.now() + 60_000;
      // Nothing said yet: the browser voice says it all. Midway: it finishes the reply.
      return i === 0 ? "unavailable" : speakBrowser(parts.slice(i), mine);
    }
    if (mine !== run) return "stopped";
    if (i + 1 < parts.length) next = recording(parts[i + 1], sigs?.[i + 1], controller.signal);
    const result = await play(buffer, mine);
    if (result !== "done") return result;
  }
  return mine === run ? "done" : "stopped";
}

/** Stops the sound now; `run` decides who gives up. */
function halt(cancelSynth: boolean) {
  loading?.abort();
  loading = null;
  const p = playing;
  playing = null;
  try {
    p?.stop();
  } catch {
    /* already stopped */
  }
  guideSignal.loudness = null;
  if (!browserSpeech()) return;
  const synth = window.speechSynthesis;
  if (cancelSynth || synth.speaking || synth.pending) {
    synth.cancel();
    lastCancel = performance.now();
  }
}

/* ───────────────────────── the browser's voice ───────────────────────── */

let voice: SpeechSynthesisVoice | null | undefined; // undefined: not picked yet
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

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function speakBrowser(parts: string[], mine: number): Promise<SpeakResult> {
  if (!browserSpeech()) return "failed";
  // Chrome can drop an utterance queued straight after cancel().
  const since = performance.now() - lastCancel;
  if (since < 90) await wait(90 - since);
  if (voice === undefined) voice = pick(await voices());
  for (const part of parts) {
    if (mine !== run) return "stopped";
    const result = await utter(part, mine);
    if (result !== "done") return result;
  }
  return mine === run ? "done" : "stopped";
}

/* ───────────────────────── speaking ───────────────────────── */

/**
 * Phones only let a page make sound once it has, inside a tap. Call this from the tap that opens
 * the guide (or turns the voice on), before anything asynchronous.
 */
export function primeSpeech() {
  if (natural) {
    const c = audio();
    if (c) {
      // iOS: play even with the silent switch on, like a video would.
      const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
      try {
        if (session) session.type = "playback";
      } catch {
        /* older Safari */
      }
      void c.resume().catch(() => {});
      const blip = c.createBufferSource();
      blip.buffer = c.createBuffer(1, 1, c.sampleRate);
      blip.connect(c.destination);
      blip.start();
    }
  }
  if (!browserSpeech()) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  window.speechSynthesis.speak(u);
}

export function stopSpeech() {
  run++;
  guideSignal.speaking = false;
  halt(true);
}

/**
 * Speaks `text`, in the natural voice where the site has one. `sigs` are an AI answer's sentence
 * signatures (see Reply.sigs). "stopped" when something else took over; "failed" when nothing
 * can speak.
 */
export async function speak(text: string, sigs?: string[]): Promise<SpeakResult> {
  const mine = ++run;
  halt(false);
  const parts = sentences(text);
  if (!parts.length) return "done";
  if (natural && Date.now() > naturalDownUntil) {
    const result = await speakNatural(parts, sigs, mine);
    if (result !== "unavailable") return result;
    if (mine !== run) return "stopped";
  }
  return speakBrowser(parts, mine);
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
