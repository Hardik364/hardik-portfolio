/**
 * Tiny UI sounds, synthesised with the Web Audio API — no audio files to download.
 * Off by default; the visitor's choice is remembered in localStorage.
 *
 * Browsers only allow audio after a user gesture, so the AudioContext is created on the first
 * click or key press after sounds are switched on, never earlier.
 */

import { useSyncExternalStore } from "react";

export type Sound = "hover" | "click" | "open" | "close" | "toggle" | "on" | "success";

const KEY = "hb-sound";
const listeners = new Set<() => void>();
let enabled = false;
let ctx: AudioContext | null = null;
let lastHover = 0;

if (typeof window !== "undefined") {
  try {
    enabled = localStorage.getItem(KEY) === "1";
  } catch {
    /* storage blocked — stay silent */
  }
}

export const isSoundOn = () => enabled;

export function subscribeSound(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether UI sounds are on. False during server rendering and hydration. */
export function useSoundOn() {
  return useSyncExternalStore(subscribeSound, isSoundOn, () => false);
}

export function setSound(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* not remembered — fine */
  }
  if (on) {
    unlockAudio();
    // A context created inside this click may still be starting up — chime once it runs.
    if (ctx?.state === "running") play("on");
    else void ctx?.resume().then(() => play("on"));
  }
  listeners.forEach((l) => l());
}

/** Call from a user gesture (click, key press). Creates or resumes the context when sounds are on. */
export function unlockAudio() {
  if (!enabled || typeof window === "undefined") return;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
}

function tone(
  c: AudioContext,
  { type = "sine", from, to = from, at = 0, dur, gain }: { type?: OscillatorType; from: number; to?: number; at?: number; dur: number; gain: number },
) {
  const t = c.currentTime + at;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function whoosh(c: AudioContext, dur: number, gain: number) {
  const t = c.currentTime;
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 1.4;
  band.frequency.setValueAtTime(380, t);
  band.frequency.exponentialRampToValueAtTime(2600, t + dur);
  const amp = c.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + dur * 0.35);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(band).connect(amp).connect(c.destination);
  src.start(t);
}

export function play(sound: Sound) {
  if (!enabled || !ctx || ctx.state !== "running") return;
  const c = ctx;
  switch (sound) {
    case "hover": {
      const now = performance.now();
      if (now - lastHover < 60) return;
      lastHover = now;
      tone(c, { from: 2300, to: 1900, dur: 0.035, gain: 0.012 });
      break;
    }
    case "click":
      tone(c, { type: "triangle", from: 540, to: 260, dur: 0.08, gain: 0.05 });
      break;
    case "open":
      tone(c, { from: 660, dur: 0.09, gain: 0.03 });
      tone(c, { from: 990, at: 0.06, dur: 0.12, gain: 0.03 });
      break;
    case "close":
      tone(c, { from: 990, dur: 0.08, gain: 0.025 });
      tone(c, { from: 660, at: 0.05, dur: 0.11, gain: 0.025 });
      break;
    case "toggle":
      whoosh(c, 0.42, 0.06);
      break;
    case "on":
      [523.25, 659.25, 783.99].forEach((f, i) => tone(c, { from: f, at: i * 0.07, dur: 0.22, gain: 0.03 }));
      break;
    case "success":
      [659.25, 783.99, 1046.5].forEach((f, i) => tone(c, { from: f, at: i * 0.08, dur: 0.3, gain: 0.035 }));
      break;
  }
}
