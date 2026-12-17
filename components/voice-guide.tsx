"use client";

/*
 * The voice guide. Tap the hero orb and a voice version of Hardik greets the visitor out loud, in
 * the first person, then walks them through the portfolio: a full tour, or one topic at a time from
 * the buttons, a typed question or, where the browser supports it, a spoken one. Each answer scrolls to its section. Answers always show
 * as text too, and the voice can be muted. The script is in lib/voice-guide.ts, the voice in
 * lib/speech.ts: a natural Azure voice when the site has one (`voice`), else the browser's own. When the site has a Gemini key (`ai`), typed and spoken questions go to the AI
 * at /api/guide instead, and the script answers whenever the AI can't.
 */

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { play } from "@/lib/sound";
import { canSpeak, guideSignal, primeSpeech, setNaturalVoice, speak, stopSpeech } from "@/lib/speech";
import {
  answer,
  greeting,
  spoken,
  TOPICS,
  tourEnd,
  tourSteps,
  welcomeBack,
  withLead,
  type GuideLink,
  type Reply,
  type Section,
} from "@/lib/voice-guide";
import { useGoTo } from "./actions";
import { ArrowUp, ArrowUpRight, Close, Mic, Volume, VolumeOff } from "./icons";
import { EASE } from "./motion";
import { useTransitionLink } from "./transition";

/* ───────────────────────── open state, shared with the hero orb ───────────────────────── */

let isOpen = false;
let opens = 0; // times opened: the first open greets, later ones welcome back
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
function setOpen(open: boolean) {
  if (open === isOpen) return;
  isOpen = open;
  if (open) opens++;
  guideSignal.active = open;
  listeners.forEach((l) => l());
}
const useOpen = () => useSyncExternalStore(subscribe, () => isOpen, () => false);
const useOpens = () => useSyncExternalStore(subscribe, () => opens, () => 0);

/** The visitor's choice of voice on or off, remembered between visits. */
const VOICE_KEY = "hb-guide-voice";
function voicePref() {
  try {
    return localStorage.getItem(VOICE_KEY) !== "0";
  } catch {
    return true;
  }
}

/* ───────────────────────── speech recognition (Chrome, Edge, Safari) ───────────────────────── */

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ───────────────────────── the orb's hit area ───────────────────────── */

/**
 * Goes over the hero orb, which can't take clicks itself (it sits under the hero text). A circle
 * covers the sphere, and a label under it says what tapping does.
 */
export function GuideTrigger({ show }: { show: boolean }) {
  const open = useOpen();
  const toggle = () => {
    if (isOpen) return setOpen(false);
    if (voicePref()) primeSpeech();
    setOpen(true);
  };
  return (
    <>
      <button
        type="button"
        onClick={toggle}
        aria-label={open ? "Close the voice guide" : "Open the voice guide, a spoken tour of this portfolio"}
        aria-expanded={open}
        data-cursor={open ? "Close" : "Talk"}
        className="pointer-events-auto absolute left-1/2 top-1/2 h-[56%] w-[56%] -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-bg"
      />
      <motion.button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={toggle}
        className="pointer-events-auto absolute right-[22vw] top-[43%] flex items-center gap-2 whitespace-nowrap rounded-full border border-line-strong bg-bg/55 px-3.5 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.18em] text-fg/80 backdrop-blur transition-colors hover:text-fg sm:left-1/2 sm:right-auto sm:-translate-x-1/2 md:top-[79%]"
        initial={{ opacity: 0, y: 10 }}
        animate={show ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 1, ease: EASE, delay: 1.3 }}
      >
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-70" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
        </span>
        {open ? (
          "Close the guide"
        ) : (
          <>
            <span className="md:hidden">Tap for a tour</span>
            <span className="hidden md:inline">Start the voice tour</span>
          </>
        )}
      </motion.button>
    </>
  );
}

/* ───────────────────────── the guide ───────────────────────── */

type Msg = { id: number; from: "guide" | "you"; text: string; links?: GuideLink[]; note?: boolean };
type Tour = { step: number; waiting: boolean };

const SECTION_IDS: Record<string, Section> = {
  about: "#about",
  work: "#work",
  experience: "#experience",
  services: "#services",
  skills: "#skills",
  contact: "#contact",
};

/** A typed question that is just a topic's name ("skills") gets the topic's instant answer. */
const isTopic = (q: string) => {
  const s = q.toLowerCase().replace(/[^a-z ]/g, "").trim();
  return TOPICS.some((t) => s === t.ask || s === t.label.toLowerCase());
};

/** `ai`: typed and spoken questions go to the AI. `voice`: the natural voice's name, if the site has one. */
export function VoiceGuide({ ai, voice }: { ai: boolean; voice: string | null }) {
  const open = useOpen();
  const openCount = useOpens();
  const [mounted, setMounted] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false); // a reply is being spoken
  const [voiceOn, setVoiceOn] = useState(true);
  const [voiceOk, setVoiceOk] = useState(true);
  const [tour, setTour] = useState<Tour | null>(null);
  const [canListen, setCanListen] = useState(false);
  const [listening, setListening] = useState(false);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false); // waiting on the AI

  const voiceOnRef = useRef(true);
  const voiceOkRef = useRef(true);
  const talkId = useRef(0);
  const tourId = useRef(0);
  const nextId = useRef(0);
  const greetedFor = useRef(0);
  const askId = useRef(0); // bumped by every question; a late AI answer to an older one is dropped
  const history = useRef<{ role: "user" | "guide"; text: string }[]>([]);
  const wasOpen = useRef(false);
  const recognition = useRef<Recognition | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const goTo = useGoTo();
  const goToRef = useRef(goTo);
  useEffect(() => {
    goToRef.current = goTo;
  });

  useEffect(() => {
    setNaturalVoice(voice);
  }, [voice]);

  useEffect(() => {
    setMounted(true);
    const on = voicePref();
    voiceOnRef.current = on;
    setVoiceOn(on);
    const ok = canSpeak();
    voiceOkRef.current = ok;
    setVoiceOk(ok);
    setCanListen(!!recognitionCtor());
    return () => {
      setOpen(false);
      stopSpeech();
      recognition.current?.abort();
    };
  }, []);

  const push = (m: Omit<Msg, "id">) => {
    if (!m.note) history.current = [...history.current.slice(-11), { role: m.from === "you" ? "user" : "guide", text: m.text }];
    setMessages((list) => [...list.slice(-60), { ...m, id: ++nextId.current }]);
  };

  /** Speaks a reply, if the voice is on. "silent" when it isn't (or can't be). */
  async function talk(reply: Reply): Promise<"done" | "stopped" | "silent"> {
    if (!voiceOnRef.current || !voiceOkRef.current) return "silent";
    const id = ++talkId.current;
    setBusy(true);
    const result = await speak(spoken(reply), reply.sigs);
    if (id === talkId.current) setBusy(false);
    if (result === "failed") {
      voiceOkRef.current = false;
      setVoiceOk(false);
      push({ from: "guide", text: "I can't speak in this browser, so I'll answer in text.", note: true });
      return "silent";
    }
    return result;
  }

  /** Shows a reply, scrolls to its section and speaks it. */
  function respond(reply: Reply, lead?: string) {
    if (reply.section) goToRef.current(reply.section);
    const said = withLead(reply, lead);
    push({ from: "guide", text: said.text, links: said.links });
    return talk(said);
  }

  function endTour() {
    tourId.current++;
    setTour(null);
  }

  /** Plays the tour from step `from`. With the voice off, it waits on each step for "Next". */
  async function playTour(from: number) {
    const id = ++tourId.current;
    const steps = tourSteps();
    for (let i = from; i < steps.length; i++) {
      setTour({ step: i, waiting: false });
      const result = await respond(steps[i].reply, steps[i].lead);
      if (id !== tourId.current) return;
      if (result === "silent" || (result === "stopped" && !voiceOnRef.current)) {
        setTour({ step: i, waiting: true });
        return;
      }
      if (result === "stopped") return endTour();
      await wait(700);
      if (id !== tourId.current) return;
    }
    endTour();
    void respond(tourEnd);
  }

  function nextStep() {
    if (!tour) return;
    stopSpeech();
    if (tour.step + 1 < tourSteps().length) void playTour(tour.step + 1);
    else {
      endTour();
      void respond(tourEnd);
    }
  }

  /** A topic button (`label`) or a typed or spoken question (`typed`). */
  function ask(input: string, { label, typed = false }: { label?: string; typed?: boolean } = {}) {
    const q = input.trim();
    if (!q) return;
    const id = ++askId.current;
    setThinking(false);
    push({ from: "you", text: label ?? q });
    endTour();
    const intent = answer(q);
    if (intent.kind === "stop") {
      stopSpeech();
      push({ from: "guide", text: "Okay, I'll stop there. Pick a topic whenever you're ready." });
    } else if (intent.kind === "tour") void playTour(0);
    else if (typed && ai && !isTopic(q)) void askAi(q, intent.reply, id);
    else void respond(intent.reply);
  }

  /**
   * Asks the AI; on any failure, gives the script's answer instead. The script's links for the
   * same question (the resume, a project's pages, ways to get in touch) go under the AI's answer.
   */
  async function askAi(q: string, fallback: Reply, id: number) {
    stopSpeech();
    setThinking(true);
    let reply = fallback;
    try {
      const res = await fetch("/api/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, history: history.current.slice(0, -1).slice(-6) }),
        signal: AbortSignal.timeout(22_000),
      });
      const data = (await res.json().catch(() => null)) as { answer?: unknown; section?: unknown; sigs?: unknown } | null;
      if (res.ok && typeof data?.answer === "string" && data.answer.trim()) {
        reply = {
          text: data.answer.trim(),
          section: typeof data.section === "string" ? SECTION_IDS[data.section] : undefined,
          links: fallback.links,
          sigs: Array.isArray(data.sigs) && data.sigs.every((x) => typeof x === "string") ? data.sigs : undefined,
        };
      }
    } catch {
      /* offline or timed out: the script answers */
    }
    if (id !== askId.current || !isOpen) return;
    setThinking(false);
    void respond(reply);
  }

  function close() {
    askId.current++;
    setThinking(false);
    const hadFocus = !!panelRef.current?.contains(document.activeElement);
    setOpen(false);
    if (hadFocus) requestAnimationFrame(() => returnFocus.current?.focus({ preventScroll: true }));
  }

  function toggleVoice() {
    const on = !voiceOnRef.current;
    voiceOnRef.current = on;
    setVoiceOn(on);
    try {
      localStorage.setItem(VOICE_KEY, on ? "1" : "0");
    } catch {
      /* not remembered — fine */
    }
    if (on) primeSpeech();
    else stopSpeech();
  }

  function listen() {
    if (recognition.current) return recognition.current.stop();
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    endTour();
    stopSpeech();
    const r = new Ctor();
    r.lang = /^en\b/i.test(navigator.language) ? navigator.language : "en-US";
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    let heard = "";
    // Browsers end a silent session on their own, but not all of them: don't listen forever.
    const guard = setTimeout(() => r.stop(), 12000);
    r.onresult = (e) => {
      let text = "";
      let final = false;
      for (let i = 0; i < e.results.length; i++) {
        text += e.results[i][0].transcript;
        if (e.results[i].isFinal) final = true;
      }
      setDraft(text);
      if (final) heard = text;
    };
    r.onerror = (e) => {
      const text =
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "I can't hear you: microphone access is blocked. You can type your question instead."
          : e.error === "no-speech"
            ? "I didn't catch that. Try again, or type your question."
            : e.error === "aborted"
              ? ""
              : "Voice input isn't working in this browser right now. You can type your question instead.";
      if (text) push({ from: "guide", text, note: true });
    };
    r.onend = () => {
      clearTimeout(guard);
      recognition.current = null;
      setListening(false);
      if (heard.trim()) {
        setDraft("");
        ask(heard, { typed: true });
      }
    };
    try {
      r.start();
      recognition.current = r;
      setListening(true);
    } catch {
      clearTimeout(guard);
      push({ from: "guide", text: "Voice input isn't working in this browser right now. You can type your question instead.", note: true });
    }
  }

  // Greet on open; stop everything on close.
  useEffect(() => {
    if (open && greetedFor.current !== openCount) {
      greetedFor.current = openCount;
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      play("open");
      void respond(openCount === 1 ? greeting(ai) : welcomeBack);
    } else if (!open && wasOpen.current) {
      endTour();
      stopSpeech();
      recognition.current?.abort();
      play("close");
    }
    wasOpen.current = open;
  }, [open, openCount]); // on open and close only: the helpers it calls change every render

  useEffect(() => {
    if (open) panelRef.current?.focus({ preventScroll: true });
  }, [open]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [messages.length, open]);

  if (!mounted) return null;

  const steps = tourSteps().length;
  const status = listening
    ? "Listening"
    : thinking
      ? "Thinking"
      : busy
        ? "Speaking"
        : tour
          ? `Tour · ${tour.step + 1} of ${steps}`
          : !voiceOk
            ? "Text only"
            : !voiceOn
              ? "Voice off"
              : "Ready";

  const chips = tour
    ? [
        { label: tour.step + 1 < steps ? "Next" : "Finish", run: nextStep, primary: true },
        {
          label: "End tour",
          run: () => {
            endTour();
            stopSpeech();
          },
          primary: false,
        },
      ]
    : TOPICS.map((t, i) => ({ label: t.label, run: () => ask(t.ask, { label: t.label }), primary: i === 0 }));

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="guide"
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.stopPropagation();
            close();
          }}
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98 }}
          transition={{ duration: 0.45, ease: EASE }}
          style={{ transformOrigin: "100% 100%" }}
          className="fixed inset-x-2 bottom-2 z-[35] flex max-h-[64svh] flex-col overflow-hidden rounded-[24px] border border-line bg-card/90 text-fg shadow-[0_24px_70px_-18px_rgb(0_0_0/0.45)] outline-none backdrop-blur-xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:max-h-[min(78svh,640px)] sm:w-[392px]"
        >
          <header className="flex items-center gap-3 border-b border-line py-3 pl-4 pr-3">
            <span className="guide-orb h-9 w-9 shrink-0 rounded-full" data-speaking={busy ? "true" : undefined} aria-hidden />
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-sm font-medium leading-tight">
                Hardik <span className="font-normal text-muted">· {ai ? "AI voice" : "voice guide"}</span>
              </h2>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                {(busy || listening) && (
                  <span className="guide-eq" aria-hidden>
                    <i />
                    <i />
                    <i />
                  </span>
                )}
                {status}
              </p>
            </div>
            {voiceOk && (
              <button
                type="button"
                onClick={toggleVoice}
                aria-pressed={!voiceOn}
                aria-label="Mute the voice"
                data-cursor={voiceOn ? "Mute" : "Voice"}
                className="grid h-9 w-9 place-items-center rounded-full border border-line-strong transition-colors hover:border-fg"
              >
                {voiceOn ? <Volume className="h-4 w-4" /> : <VolumeOff className="h-4 w-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={close}
              aria-label="Close the voice guide"
              data-cursor="Close"
              className="grid h-9 w-9 place-items-center rounded-full border border-line-strong transition-colors hover:border-fg"
            >
              <Close className="h-4 w-4" />
            </button>
          </header>

          <div
            ref={listRef}
            data-lenis-prevent
            role="log"
            aria-live="polite"
            aria-label="Conversation"
            className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-4 py-4"
          >
            {messages.map((m) => (
              <Message key={m.id} m={m} />
            ))}
            {thinking && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-1 py-1" aria-label="Thinking">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="h-1.5 w-1.5 rounded-full bg-muted"
                    animate={{ opacity: [0.25, 1, 0.25] }}
                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }}
                  />
                ))}
              </motion.div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 px-4 pb-3 pt-1">
            {chips.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={c.run}
                className={`rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                  c.primary
                    ? "border-transparent bg-accent text-accent-fg hover:opacity-90"
                    : "border-line-strong hover:border-fg hover:bg-fg hover:text-bg"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = draft;
              setDraft("");
              ask(q, { typed: true });
            }}
            className="flex items-center gap-2 border-t border-line py-2 pl-4 pr-2"
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={listening ? "Listening…" : ai ? "Ask me anything about my work…" : "Ask about my work, skills…"}
              aria-label="Ask the guide a question"
              enterKeyHint="send"
              className="min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-muted"
            />
            {canListen && (
              <button
                type="button"
                onClick={listen}
                aria-pressed={listening}
                aria-label={listening ? "Stop listening" : "Ask out loud"}
                title={listening ? "Stop listening" : "Ask out loud: your browser turns your speech into text"}
                className={`relative grid h-9 w-9 place-items-center rounded-full border transition-colors ${
                  listening ? "border-transparent bg-accent text-accent-fg" : "border-line-strong hover:border-fg"
                }`}
              >
                {listening && <span className="absolute inset-0 animate-ping rounded-full bg-accent/40" aria-hidden />}
                <Mic className="relative h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send"
              className="grid h-9 w-9 place-items-center rounded-full bg-fg text-bg transition-opacity disabled:opacity-30"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </form>
          {ai && (
            <p className="px-4 pb-2.5 text-[10.5px] leading-snug text-muted">
              An AI (Google&apos;s Gemini) answers typed and spoken questions as me, so it can get things
              wrong. Please don&apos;t share personal details.
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Message({ m }: { m: Msg }) {
  const enter = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, ease: EASE } };
  if (m.from === "you") {
    return (
      <motion.p
        {...enter}
        className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-fg px-3.5 py-2 text-[13.5px] leading-snug text-bg"
      >
        {m.text}
      </motion.p>
    );
  }
  return (
    <motion.div {...enter} className="max-w-[94%]">
      <p className={`text-[14px] leading-relaxed ${m.note ? "text-muted" : ""}`}>{m.text}</p>
      {m.links?.length ? <GuideLinks links={m.links} /> : null}
    </motion.div>
  );
}

function GuideLinks({ links }: { links: GuideLink[] }) {
  const link = useTransitionLink();
  const cls =
    "group inline-flex items-center gap-1 rounded-full border border-line-strong px-3 py-1 text-[12.5px] transition-colors hover:border-fg";
  const arrow = (
    <ArrowUpRight className="h-3 w-3 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
  );
  return (
    <div className="mt-2.5 flex flex-wrap gap-1.5">
      {links.map((l) =>
        l.external ? (
          <a key={l.href} href={l.href} target="_blank" rel="noopener" className={cls}>
            {l.label}
            {arrow}
          </a>
        ) : l.href.startsWith("/") ? (
          <Link key={l.href} href={l.href} onClick={link(l.href)} className={cls}>
            {l.label}
            {arrow}
          </Link>
        ) : (
          <a key={l.href} href={l.href} className={cls}>
            {l.label}
            {arrow}
          </a>
        ),
      )}
    </div>
  );
}
