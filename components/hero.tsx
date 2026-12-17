"use client";

import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { profile } from "@/lib/data";
import { useLoaded } from "./chrome";
import { ArrowDown, ArrowUpRight } from "./icons";
import { EASE, Magnetic, RollText } from "./motion";
import { useScrollTo } from "./providers";
import { SignalField } from "./signal-field";
import { GuideTrigger, VoiceGuide } from "./voice-guide";
import { VoiceOrb } from "./voice-orb";

/** Where the voice orb sits; its tap target is laid out in the same box. */
const ORB_BOX =
  "absolute right-[-17vw] top-[7svh] aspect-square w-[72vw] sm:right-[-6vw] sm:top-[12svh] sm:w-[60vw] md:right-[-1vw] md:top-[11svh] md:w-[min(42vw,580px)] xl:right-[1vw]";

function Letters({ word, show, delay, className }: { word: string; show: boolean; delay: number; className?: string }) {
  return (
    <span className={`-mb-[0.22em] inline-flex overflow-hidden pb-[0.22em] pr-[0.04em] ${className ?? ""}`} aria-hidden>
      {word.split("").map((ch, i) => (
        <motion.span
          key={i}
          className="inline-block will-change-transform"
          initial={{ y: "105%", rotate: 8 }}
          animate={show ? { y: "0%", rotate: 0 } : undefined}
          transition={{ duration: 1.1, ease: EASE, delay: delay + i * 0.045 }}
        >
          {ch}
        </motion.span>
      ))}
    </span>
  );
}

function Rotator({ words, show }: { words: string[]; show: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!show) return;
    const id = setInterval(() => setI((n) => (n + 1) % words.length), 2600);
    return () => clearInterval(id);
  }, [show, words.length]);
  return (
    <span className="relative inline-grid overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={words[i]}
          className="col-start-1 row-start-1 whitespace-nowrap font-serif italic text-accent"
          initial={{ y: "100%", opacity: 0, filter: "blur(6px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-100%", opacity: 0, filter: "blur(6px)" }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          {words[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function LocalTime() {
  const [t, setT] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: profile.timezone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const tick = () => setT(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{t || "--:--:--"} IST</span>;
}

/**
 * `ai`: the voice guide can send free-form questions to the AI (a Gemini key is set). `voice`: the
 * natural voice's name (Azure is set up), or null for the browser's voice.
 */
export function Hero({ ai = false, voice = null }: { ai?: boolean; voice?: string | null }) {
  const show = useLoaded();
  const ref = useRef<HTMLElement>(null);
  const scrollTo = useScrollTo();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const nameY = useTransform(scrollYProgress, [0, 1], ["0%", "35%"]);
  const nameScale = useTransform(scrollYProgress, [0, 1], [1, 0.88]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const fieldY = useTransform(scrollYProgress, [0, 1], ["0%", "25%"]);
  const orbY = useTransform(scrollYProgress, [0, 1], ["0%", "45%"]);
  const orbScale = useTransform(scrollYProgress, [0, 1], [1, 0.8]);

  const fadeUp = (d: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: show ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: 1, ease: EASE, delay: d },
  });

  return (
    <section ref={ref} id="top" className="relative flex min-h-[100svh] flex-col overflow-hidden px-5 pb-8 pt-28 md:px-10">
      <motion.div className="absolute inset-0" style={{ y: fieldY }}>
        <SignalField className="h-full w-full" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,var(--bg)_80%)]" />
      </motion.div>

      {/* The voice orb, a nod to the voice agents I build. Tapping it starts the voice guide. */}
      <motion.div className={`pointer-events-none ${ORB_BOX}`} style={{ y: orbY, scale: orbScale, opacity: fade }}>
        <VoiceOrb show={show} className="h-full w-full" />
      </motion.div>

      <motion.div className="relative z-10 mx-auto flex w-full max-w-[1400px] flex-1 flex-col" style={{ opacity: fade }}>
        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
          <motion.div {...fadeUp(0.1)} className="flex items-center gap-2.5 rounded-full border border-line bg-bg/60 px-3.5 py-2 backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Available for freelance &amp; full-time
          </motion.div>
          <motion.div {...fadeUp(0.2)} className="hidden gap-6 sm:flex">
            <span>{profile.location}</span>
            <LocalTime />
          </motion.div>
        </div>

        <motion.h1
          className="mt-auto pt-16 text-[26vw] font-semibold md:text-[clamp(4.2rem,17vw,17.5rem)] leading-[0.82] tracking-[-0.055em]"
          style={{ y: nameY, scale: nameScale, transformOrigin: "left bottom" }}
          aria-label={profile.name}
        >
          <Letters word={profile.first} show={show} delay={0.15} />
          <br />
          <span className="flex items-end gap-[0.06em] pl-[0.6em] md:pl-[1.4em]">
            <Letters word={profile.last} show={show} delay={0.4} className="font-serif font-normal italic tracking-[-0.03em]" />
            <motion.span
              aria-hidden
              className="mb-[0.14em] inline-block h-[0.14em] w-[0.14em] rounded-full bg-accent"
              initial={{ scale: 0 }}
              animate={show ? { scale: 1 } : undefined}
              transition={{ type: "spring", stiffness: 300, damping: 12, delay: 0.95 }}
            />
          </span>
        </motion.h1>

        <div className="mt-10 grid gap-8 border-t border-line pt-8 md:mt-14 md:grid-cols-12 md:items-end">
          <motion.p {...fadeUp(0.75)} className="text-2xl leading-tight tracking-tight md:col-span-6 md:text-[2.1rem]">
            {profile.role} building <br className="hidden sm:block" />
            <Rotator words={profile.rotating} show={show} />
          </motion.p>
          <motion.div {...fadeUp(0.9)} className="md:col-span-6 md:pl-10">
            <p className="max-w-md text-[15px] leading-relaxed text-muted">
              I ship production web apps end to end — and test them like someone is trying to break
              them. Currently open to freelance projects and full-time roles.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Magnetic>
                <button
                  onClick={() => scrollTo("#contact")}
                  className="group flex h-12 items-center gap-3 rounded-full bg-accent pl-6 pr-2 text-sm font-medium text-accent-fg"
                >
                  <RollText>Let&apos;s work together</RollText>
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-accent-fg/15 transition-transform duration-500 group-hover:rotate-45">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </button>
              </Magnetic>
              <Magnetic>
                <button
                  onClick={() => scrollTo("#work")}
                  className="flex h-12 items-center rounded-full border border-line-strong px-6 text-sm font-medium transition-colors hover:border-fg"
                >
                  <RollText>See my work</RollText>
                </button>
              </Magnetic>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* The orb's tap target, above the hero text (the orb itself sits under it). */}
      <motion.div className={`pointer-events-none z-20 ${ORB_BOX}`} style={{ y: orbY, scale: orbScale, opacity: fade }}>
        <GuideTrigger show={show} />
      </motion.div>
      <VoiceGuide ai={ai} voice={voice} />

      <motion.button
        {...fadeUp(1.2)}
        onClick={() => scrollTo("#about")}
        className="relative z-10 mx-auto mt-8 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted"
        aria-label="Scroll down"
      >
        <motion.span animate={{ y: [0, 5, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}>
          <ArrowDown className="h-3.5 w-3.5" />
        </motion.span>
        Scroll
      </motion.button>
    </section>
  );
}
