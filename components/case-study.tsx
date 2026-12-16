"use client";

import Link from "next/link";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { CaseStudy } from "@/lib/case-studies";
import { profile } from "@/lib/data";
import { FrameBar, Shot } from "./browser-frame";
import { markIntroSeen } from "./chrome";
import { CodeBlock } from "./code-block";
import {
  CallIllustration,
  Diagram,
  FLEX_DIAGRAM,
  FLEX_DIAGRAM_TALL,
  OPENCHAT_DIAGRAM,
  OPENCHAT_DIAGRAM_TALL,
  SquatIllustration,
} from "./diagrams";
import { ArrowLeft, ArrowUpRight, GitHub, Pause, Play } from "./icons";
import { Counter, EASE, Magnetic, Reveal, RollText, ScrambleText, ScrollWords, SplitReveal } from "./motion";
import { Footer } from "./sections";
import { TransitionReady, useTransitionLink } from "./transition";

const DIAGRAMS = {
  openchat: { wide: OPENCHAT_DIAGRAM, tall: OPENCHAT_DIAGRAM_TALL },
  flexitout: { wide: FLEX_DIAGRAM, tall: FLEX_DIAGRAM_TALL },
} as const;

/** Seconds each walkthrough step stays on screen while it plays by itself. */
const STEP_SECONDS = 6;

const pad = (n: number) => String(n).padStart(2, "0");

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  return reduce;
}

export function CaseStudyView({
  cs,
  next,
  index,
  total,
}: {
  cs: CaseStudy;
  next: CaseStudy;
  index: number;
  total: number;
}) {
  // Someone who lands here first shouldn't sit through the intro when they go to the home page.
  useEffect(() => markIntroSeen(), []);

  return (
    <>
      <TransitionReady />
      <main className="overflow-x-clip">
        <Hero cs={cs} index={index} total={total} />
        <Overview cs={cs} />
        <Challenge cs={cs} />
        <Visual cs={cs} />
        <Walkthrough cs={cs} />
        <Decisions cs={cs} />
        <CodeSection cs={cs} />
        <Infra cs={cs} />
        <NextProject next={next} />
        <Cta />
      </main>
    </>
  );
}

/* ───────────────────────── Shared headings ───────────────────────── */

function Eyebrow({ i, label }: { i: string; label: string }) {
  return (
    <Reveal y={16}>
      <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
        <span className="text-accent">({i})</span>
        <motion.span
          className="h-px w-10 origin-left bg-line-strong"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: EASE, delay: 0.2 }}
        />
        <ScrambleText on="view">{label}</ScrambleText>
      </p>
    </Reveal>
  );
}

function Head({ i, eyebrow, title }: { i: string; eyebrow: string; title: string }) {
  return (
    <div>
      <Eyebrow i={i} label={eyebrow} />
      <SplitReveal
        as="h2"
        text={title}
        className="mt-5 block max-w-[18ch] text-[clamp(2.2rem,4.6vw,4.2rem)] font-semibold leading-[0.98] tracking-[-0.04em]"
      />
    </div>
  );
}

/* ───────────────────────── Hero ───────────────────────── */

function Hero({ cs, index, total }: { cs: CaseStudy; index: number; total: number }) {
  const link = useTransitionLink();
  // Arrived through the screenshot morph? Then the screenshot is already in place — skip its intro.
  const [morphed] = useState(
    () => typeof document !== "undefined" && document.documentElement.classList.contains("nav-vt-morph"),
  );
  const frame = useRef<HTMLDivElement>(null);
  // Parallax only starts once the screenshot reaches the top of the screen, so on arrival it is at
  // rest — exactly matching the card it grew out of.
  const { scrollYProgress } = useScroll({ target: frame, offset: ["start start", "end start"] });
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, 1.1]);
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "4%"]);

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 1, ease: EASE, delay },
  });

  const extra = cs.stack.length - 4;
  const meta = [
    { k: "Role", v: cs.role },
    { k: "Timeline", v: cs.timeline },
    { k: "Context", v: cs.context },
    { k: "Built with", v: cs.stack.slice(0, 4).join(", ") + (extra > 0 ? ` +${extra} more` : "") },
  ];

  return (
    <header className="relative px-5 pt-28 md:px-10 md:pt-36">
      <div className="mx-auto max-w-[1400px]">
        <motion.div
          {...rise(0)}
          className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-muted"
        >
          <Link href="/#work" onClick={link("/#work")} className="group flex items-center gap-2 transition-colors hover:text-fg">
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-translate-x-1" />
            <ScrambleText>All work</ScrambleText>
          </Link>
          <span>
            Case study <span className="text-accent">{pad(index + 1)}</span> / {pad(total)}
          </span>
        </motion.div>

        <div className="mt-14 grid gap-10 md:mt-20 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <motion.p
              {...rise(0.1)}
              className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              {cs.context} · {cs.year}
            </motion.p>
            <SplitReveal
              as="h1"
              text={cs.name}
              by="char"
              delay={0.15}
              stagger={0.04}
              className="mt-6 block text-[clamp(3.4rem,12.5vw,11rem)] font-semibold leading-[0.88] tracking-[-0.055em]"
            />
            <motion.p
              {...rise(0.45)}
              className="mt-6 max-w-2xl font-serif text-[clamp(1.6rem,3vw,2.5rem)] italic leading-[1.1] text-muted"
            >
              {cs.tagline}
            </motion.p>
          </div>

          <motion.div {...rise(0.6)} className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
            <Magnetic strength={0.25}>
              <a
                href={cs.live}
                target="_blank"
                rel="noopener"
                className="group flex h-12 items-center gap-3 rounded-full bg-fg pl-6 pr-2 text-sm font-medium text-bg"
              >
                <RollText>Visit live site</RollText>
                <span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-accent-fg transition-transform duration-500 group-hover:rotate-45">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </a>
            </Magnetic>
            {cs.code && (
              <Magnetic strength={0.25}>
                <a
                  href={cs.code}
                  target="_blank"
                  rel="noopener"
                  className="flex h-12 items-center gap-2 rounded-full border border-line-strong px-5 text-sm font-medium transition-colors hover:border-fg"
                >
                  <GitHub className="h-4 w-4" />
                  <RollText>Source</RollText>
                </a>
              </Magnetic>
            )}
          </motion.div>
        </div>

        <dl className="mt-14 grid grid-cols-2 border-t border-line md:mt-20 md:grid-cols-4">
          {meta.map((m, i) => (
            <motion.div key={m.k} {...rise(0.65 + i * 0.07)} className="border-b border-line py-5 pr-4 md:border-b-0 md:py-6">
              <dt className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{m.k}</dt>
              <dd className="mt-2 text-[15px] leading-snug">{m.v}</dd>
            </motion.div>
          ))}
        </dl>
      </div>

      <div ref={frame} className="mx-auto mt-4 max-w-[1440px] md:mt-8">
        <motion.div
          initial={morphed ? false : { clipPath: "inset(12% 7% 0% 7% round 1.5rem)", y: 60, opacity: 0 }}
          animate={{ clipPath: "inset(0% 0% 0% 0% round 1.5rem)", y: 0, opacity: 1 }}
          transition={{ duration: 1.4, ease: EASE, delay: 0.3 }}
          className="overflow-hidden rounded-[1.5rem] border border-line bg-bg-2 shadow-[0_60px_120px_-60px_rgb(0_0_0/0.5)]"
        >
          <FrameBar url={cs.live} />
          {/* `data-vt-target`: the screenshot on the previous page grows into this box. */}
          <div data-vt-target className="relative aspect-[16/10] overflow-hidden">
            <motion.div className="absolute inset-0" style={{ scale: imgScale, y: imgY }}>
              <Shot
                name={cs.shot.name}
                themed={cs.shot.themed}
                alt={`${cs.name} — screenshot of the live product`}
                sizes="(min-width: 1440px) 1440px, 100vw"
                important
                video
              />
            </motion.div>
          </div>
        </motion.div>
      </div>
    </header>
  );
}

/* ───────────────────────── Overview + numbers ───────────────────────── */

function Overview({ cs }: { cs: CaseStudy }) {
  return (
    <section className="px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto grid max-w-[1400px] gap-10 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <Eyebrow i="01" label="Overview" />
        </div>
        <div className="lg:col-span-9">
          <ScrollWords
            text={cs.summary}
            className="text-[clamp(1.7rem,3.3vw,3.1rem)] font-medium leading-[1.12] tracking-[-0.03em]"
          />
          <div className={`mt-16 grid grid-cols-2 border-t border-line ${cs.stats.length > 3 ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
            {cs.stats.map((s, i) => (
              <Reveal
                key={s.label}
                delay={i * 0.08}
                className="border-b border-line py-7 pr-4 md:border-b-0 md:border-r md:px-6 md:first:pl-0 md:last:border-r-0"
              >
                <p className="text-[clamp(2.2rem,4.4vw,3.8rem)] font-semibold leading-none tracking-[-0.05em]">
                  <Counter value={s.value} prefix={s.prefix} suffix={s.suffix} decimals={s.decimals} />
                </p>
                <p className="mt-3 max-w-[20ch] text-sm text-muted">{s.label}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Challenge + goals ───────────────────────── */

function Challenge({ cs }: { cs: CaseStudy }) {
  return (
    <section className="px-5 py-24 md:px-10 md:py-32">
      <div className="mx-auto grid max-w-[1400px] gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Head i="02" eyebrow="The challenge" title="What made it hard" />
          <Reveal delay={0.1}>
            <p className="mt-8 text-lg leading-relaxed text-fg/80 md:text-xl">{cs.challenge}</p>
          </Reveal>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <Reveal>
            <div className="rounded-[2rem] border border-line bg-card p-7 md:p-10">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">What it had to do</p>
              <ul className="mt-4 divide-y divide-line">
                {cs.goals.map((g, i) => (
                  <li key={g} className="flex gap-4 py-5">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <motion.path
                          d="m5 12 5 5 9-10"
                          initial={{ pathLength: 0 }}
                          whileInView={{ pathLength: 1 }}
                          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                          transition={{ duration: 0.6, ease: EASE, delay: 0.3 + i * 0.15 }}
                        />
                      </svg>
                    </span>
                    <motion.span
                      className="text-[15px] leading-relaxed md:text-base"
                      initial={{ opacity: 0, x: 16 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                      transition={{ duration: 0.7, ease: EASE, delay: 0.2 + i * 0.12 }}
                    >
                      {g}
                    </motion.span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Animated illustration ───────────────────────── */

function Visual({ cs }: { cs: CaseStudy }) {
  return (
    <section className="px-5 py-24 md:px-10 md:py-32">
      <div className="mx-auto grid max-w-[1400px] items-center gap-14 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Head i="03" eyebrow="In motion" title={cs.visual.title} />
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-sm text-muted">{cs.visual.caption}</p>
          </Reveal>
        </div>
        <div className="lg:col-span-8">{cs.visual.kind === "call" ? <CallIllustration /> : <SquatIllustration />}</div>
      </div>
    </section>
  );
}

/* ───────────────────────── How it works: self-playing walkthrough ───────────────────────── */

function Walkthrough({ cs }: { cs: CaseStudy }) {
  const diagram = DIAGRAMS[cs.slug];
  const steps = cs.steps;
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const reduce = usePrefersReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { amount: 0.35 });
  const progress = useMotionValue(0);
  const shown = useRef(0);
  const autoplay = playing && !reduce;

  // Advance on a timer while the walkthrough is on screen; resume where it left off.
  useEffect(() => {
    if (shown.current !== active) {
      shown.current = active;
      progress.set(0);
    }
    if (!autoplay || !inView) return;
    const controls = animate(progress, 1, {
      duration: STEP_SECONDS * (1 - progress.get()),
      ease: "linear",
      onComplete: () => setActive((a) => (a + 1) % steps.length),
    });
    return () => controls.stop();
  }, [active, autoplay, inView, progress, steps.length]);

  const pick = (i: number) => {
    setPlaying(false);
    setActive(i);
  };

  return (
    <section className="px-5 py-24 md:px-10 md:py-32">
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Head i="04" eyebrow="How it works" title={cs.diagramTitle} />
          {!reduce && (
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? "Pause the walkthrough" : "Play the walkthrough"}
              className="flex h-11 items-center gap-2.5 rounded-full border border-line-strong px-5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted transition-colors hover:border-fg hover:text-fg"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? "Pause" : "Play"}
            </button>
          )}
        </div>

        <div ref={box} className="mt-14 grid gap-10 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-7">
            <div className="rounded-[2rem] border border-line p-3 md:p-8">
              <Diagram spec={diagram.wide} focus={steps[active].focus} className="hidden h-auto w-full md:block" />
              <Diagram spec={diagram.tall} focus={steps[active].focus} className="h-auto w-full md:hidden" />
            </div>
          </Reveal>

          <ol className="lg:col-span-5">
            {steps.map((s, i) => {
              const on = active === i;
              return (
                <li key={s.title} className="relative border-t border-line last:border-b">
                  <div className="absolute inset-x-0 -top-px h-px overflow-hidden" aria-hidden>
                    {on && <motion.div className="h-full origin-left bg-accent" style={{ scaleX: autoplay ? progress : 1 }} />}
                  </div>
                  <button
                    type="button"
                    onClick={() => pick(i)}
                    aria-expanded={on}
                    className="group flex w-full items-baseline gap-4 py-5 text-left md:py-6"
                  >
                    <span className={`font-mono text-xs tabular-nums transition-colors duration-300 ${on ? "text-accent" : "text-muted"}`}>
                      {pad(i + 1)}
                    </span>
                    <span
                      className={`text-xl font-semibold tracking-[-0.02em] transition-colors duration-300 md:text-2xl ${
                        on ? "text-fg" : "text-muted group-hover:text-fg"
                      }`}
                    >
                      {s.title}
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.div
                        key="body"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.5, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <p className="pb-6 pl-9 text-[15px] leading-relaxed text-muted md:pl-10">{s.body}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Decisions ───────────────────────── */

function Decisions({ cs }: { cs: CaseStudy }) {
  return (
    <section className="px-5 py-24 md:px-10 md:py-32">
      <div className="mx-auto max-w-[1400px]">
        <Head i="05" eyebrow="Key decisions" title="Choices that mattered" />
        <div className="mt-14 grid gap-4 md:grid-cols-2">
          {cs.decisions.map((d, i) => (
            <motion.article
              key={d.title}
              className="group relative overflow-hidden rounded-[1.75rem] border border-line bg-card p-7 transition-colors duration-500 hover:border-line-strong md:p-9"
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "0px 0px -10% 0px" }}
              transition={{ duration: 0.9, ease: EASE, delay: (i % 2) * 0.1 }}
            >
              <span className="font-mono text-xs text-accent">{pad(i + 1)}</span>
              <h3 className="mt-6 text-2xl font-semibold tracking-[-0.03em] md:text-3xl">{d.title}</h3>
              <p className="mt-4 text-[15px] leading-relaxed text-muted">{d.body}</p>
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-accent transition-transform duration-700 ease-out-expo group-hover:scale-x-100"
              />
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Code ───────────────────────── */

function CodeSection({ cs }: { cs: CaseStudy }) {
  return (
    <section className="px-5 py-24 md:px-10 md:py-32">
      <div className="mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Head i="06" eyebrow="In the code" title="A closer look" />
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-sm text-muted">{cs.code_sample.lead}</p>
          </Reveal>
        </div>
        <Reveal className="min-w-0 lg:col-span-8">
          <CodeBlock source={cs.code_sample.source} file={cs.code_sample.file} caption={cs.code_sample.caption} />
        </Reveal>
      </div>
    </section>
  );
}

/* ───────────────────────── Infrastructure ───────────────────────── */

function Infra({ cs }: { cs: CaseStudy }) {
  return (
    <section className="px-5 py-24 md:px-10 md:py-32">
      <div className="mx-auto max-w-[1400px]">
        <Head i="07" eyebrow="Infrastructure" title="Where it runs" />
        <div className="relative mt-14">
          <motion.div
            aria-hidden
            className="absolute inset-x-0 top-8 hidden h-px origin-left bg-line-strong md:block"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: "0px 0px -10% 0px" }}
            transition={{ duration: 1.4, ease: EASE }}
          />
          <ol className="grid gap-10 sm:grid-cols-2 md:grid-cols-4 md:gap-6">
            {cs.infra.map((s, i) => (
              <motion.li
                key={s.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                transition={{ duration: 0.8, ease: EASE, delay: 0.2 + i * 0.12 }}
              >
                <span className="relative grid h-16 w-16 place-items-center rounded-full border border-line-strong bg-bg font-mono text-sm text-accent">
                  {pad(i + 1)}
                </span>
                <h3 className="mt-6 text-2xl font-semibold tracking-tight">{s.name}</h3>
                <p className="mt-2 max-w-[28ch] text-[15px] leading-relaxed text-muted">{s.role}</p>
              </motion.li>
            ))}
          </ol>
        </div>

        <ul className="mt-16 flex flex-wrap gap-2 border-t border-line pt-8">
          {cs.stack.map((s, i) => (
            <motion.li
              key={s}
              className="rounded-full border border-line bg-card px-3.5 py-1.5 text-sm"
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: EASE, delay: i * 0.04 }}
            >
              {s}
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────── Next project ───────────────────────── */

function NextProject({ next }: { next: CaseStudy }) {
  const link = useTransitionLink();
  const frame = useRef<HTMLDivElement>(null);
  const href = `/work/${next.slug}`;

  return (
    <section className="px-5 py-24 md:px-10 md:py-32">
      <div className="mx-auto max-w-[1400px] border-t border-line pt-10">
        <Link
          href={href}
          onClick={link(href, () => {
            // drop the hover zoom so the screenshot matches the next page's hero exactly
            const zoom = frame.current?.firstElementChild as HTMLElement | null;
            zoom?.style.setProperty("transition", "none");
            zoom?.style.setProperty("scale", "none");
            return frame.current;
          })}
          data-cursor="Next"
          className="group grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center"
        >
          <div className="lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
              <ScrambleText on="view">Next case study</ScrambleText>
            </p>
            <h2 className="mt-5 text-[clamp(3rem,8vw,7.5rem)] font-semibold leading-[0.9] tracking-[-0.05em] transition-colors duration-500 group-hover:text-accent">
              {next.name}
            </h2>
            <p className="mt-4 font-serif text-2xl italic text-muted md:text-3xl">{next.tagline}</p>
            <span className="mt-8 inline-flex h-12 items-center gap-3 rounded-full bg-fg pl-6 pr-2 text-sm font-medium text-bg">
              Read the case study
              <span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-accent-fg transition-transform duration-500 group-hover:rotate-45">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </span>
          </div>
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-line bg-bg-2 shadow-2xl transition-transform duration-700 ease-out-expo group-hover:-translate-y-2">
              <FrameBar url={next.live} />
              <div ref={frame} className="relative aspect-[16/10] overflow-hidden">
                <div className="absolute inset-0 transition-transform duration-1000 ease-out-expo group-hover:scale-[1.03]">
                  <Shot name={next.shot.name} themed={next.shot.themed} alt={`${next.name} screenshot`} />
                </div>
              </div>
            </div>
          </div>
        </Link>
      </div>
    </section>
  );
}

/* ───────────────────────── Closing call to action ───────────────────────── */

function Cta() {
  const link = useTransitionLink();
  return (
    <section className="px-2 pb-2 md:px-3 md:pb-3">
      <div className="relative overflow-hidden rounded-[2rem] bg-fg px-5 pb-10 pt-24 text-bg md:rounded-[3rem] md:px-10 md:pt-32">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[36rem] w-[36rem] rounded-full bg-accent/25 blur-[120px]" aria-hidden />
        <div className="relative mx-auto max-w-[1400px]">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-bg/60">
            <span className="text-accent">●</span> Open to work
          </p>
          <h2 className="mt-8 text-[clamp(3rem,9vw,8.5rem)] font-semibold leading-[0.9] tracking-[-0.05em]">
            <SplitReveal text="Like what" by="char" className="block" />
            <SplitReveal text="you see?" by="char" delay={0.25} className="block font-serif font-normal italic tracking-[-0.03em] text-accent" />
          </h2>
          <Reveal delay={0.2}>
            <p className="mt-8 max-w-md text-lg text-bg/70">
              I&apos;m open to full-time roles and freelance projects. Tell me what you&apos;re building.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Magnetic strength={0.3}>
                <Link
                  href="/#contact"
                  onClick={link("/#contact")}
                  className="group flex h-16 items-center gap-4 rounded-full bg-accent pl-8 pr-2.5 text-base font-medium text-accent-fg"
                >
                  <RollText>Start a conversation</RollText>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-accent-fg/15 transition-transform duration-500 group-hover:rotate-45">
                    <ArrowUpRight className="h-5 w-5" />
                  </span>
                </Link>
              </Magnetic>
              <a
                href={`mailto:${profile.email}`}
                className="flex h-16 items-center rounded-full border border-bg/20 px-7 text-sm transition-colors hover:border-bg/60"
              >
                <RollText>Email me directly</RollText>
              </a>
            </div>
          </Reveal>
          <Footer />
        </div>
      </div>
    </section>
  );
}
