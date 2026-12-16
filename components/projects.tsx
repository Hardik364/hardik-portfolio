"use client";

import Link from "next/link";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { getCaseStudy } from "@/lib/case-studies";
import { featured, moreWork, profile, type Project, type Work } from "@/lib/data";
import type { GitHubPulse as Pulse } from "@/lib/github";
import { FrameBar, Shot } from "./browser-frame";
import { GitHubPulse } from "./github-pulse";
import { ArrowUpRight, GitHub } from "./icons";
import { EASE, Magnetic, Reveal, RollText, ScrambleText } from "./motion";
import { SectionHead } from "./sections";
import { useTransitionLink } from "./transition";

const MotionLink = motion.create(Link);

/* ───────────────────────── Featured (sticky stack) ───────────────────────── */

const STACK_QUERY = "(min-width: 1024px) and (min-height: 760px)";

function useStack() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(STACK_QUERY);
    const update = () => setOn(m.matches);
    update();
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, []);
  return on;
}

export function Work({ github }: { github: Pulse | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  return (
    <section id="work" className="relative px-3 py-28 md:px-6 md:py-40">
      <div className="mx-auto max-w-[1400px] px-2 md:px-4">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <SectionHead index="02" eyebrow="Selected work" title="Things I've built" />
          <Reveal delay={0.15}>
            <p className="max-w-sm text-muted">
              Live products with real users — open them, click around, break them if you can.
            </p>
          </Reveal>
        </div>
      </div>

      <div ref={ref} className="relative mx-auto mt-16 max-w-[1440px]">
        {featured.map((p, i) => (
          <FeaturedCard key={p.name} project={p} index={i} total={featured.length} progress={scrollYProgress} />
        ))}
      </div>

      <MoreWork github={github} />
    </section>
  );
}

function FeaturedCard({
  project,
  index,
  total,
  progress,
}: {
  project: Project;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const shot = useRef<HTMLDivElement>(null);
  const link = useTransitionLink();
  const caseStudy = `/work/${project.slug}`;
  // The screenshot grows into the case-study hero. Undo the scroll zoom and hide the screen
  // recording first, so the picture that leaves this page lines up exactly with the still one
  // waiting on the next.
  const openCase = link(caseStudy, () => {
    const zoom = shot.current?.firstElementChild as HTMLElement | null;
    if (zoom) zoom.style.transform = "none";
    shot.current?.querySelectorAll("video").forEach((v) => (v.style.visibility = "hidden"));
    return shot.current;
  });
  const { scrollYProgress: local } = useScroll({ target: ref, offset: ["start end", "start start"] });
  const targetScale = 1 - (total - 1 - index) * 0.05;
  const stack = useStack();
  const scale = useTransform(progress, [index / total, 1], [1, stack ? targetScale : 1]);
  const imgScale = useTransform(local, [0, 1], [1.25, 1]);
  const imgY = useTransform(local, [0, 1], ["-8%", "0%"]);

  // pointer tilt on the screenshot
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 150, damping: 18 });
  const sry = useSpring(ry, { stiffness: 150, damping: 18 });
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const glare = useMotionTemplate`radial-gradient(600px circle at ${gx}% ${gy}%, rgba(255,255,255,0.18), transparent 45%)`;

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * 10);
    rx.set(-(py - 0.5) * 8);
    gx.set(px * 100);
    gy.set(py * 100);
  };
  const reset = () => {
    rx.set(0);
    ry.set(0);
  };

  const num = String(index + 1).padStart(2, "0");

  return (
    <div ref={ref} className="mb-6 stack:sticky stack:top-0 stack:mb-0 stack:flex stack:h-screen stack:items-center stack:justify-center">
      <motion.article
        className="relative w-full origin-top overflow-hidden rounded-[2rem] border border-line bg-card shadow-[0_40px_80px_-40px_rgb(0_0_0/0.35)] md:rounded-[2.5rem]"
        style={{ scale, top: stack ? `calc(-5vh + ${index * 28}px)` : 0 }}
      >
        <div className="grid grid-cols-1 gap-8 p-6 md:p-10 lg:grid-cols-12 lg:gap-12 lg:p-12">
          <div className="flex flex-col lg:col-span-5">
            <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
              <span>
                <span className="text-accent">{num}</span> / {String(total).padStart(2, "0")} · {project.period}
              </span>
              <span className="hidden sm:inline">Featured</span>
            </div>
            <h3 className="mt-6 text-[clamp(2.8rem,6vw,5.5rem)] font-semibold leading-[0.9] tracking-[-0.05em]">
              {project.name}
            </h3>
            <p className="mt-3 font-serif text-2xl italic text-muted md:text-3xl">{project.tagline}</p>
            <p className="mt-6 text-[15px] leading-relaxed text-fg/80">{project.description}</p>

            <dl className="mt-8 grid grid-cols-3 gap-4 border-y border-line py-5">
              {project.metrics.map((m) => (
                <div key={m.v}>
                  <dt className="text-xl font-semibold tracking-tight md:text-2xl">{m.k}</dt>
                  <dd className="mt-1 text-xs text-muted">{m.v}</dd>
                </div>
              ))}
            </dl>

            <ul className="mt-6 flex flex-wrap gap-1.5">
              {project.stack.map((s) => (
                <li key={s} className="rounded-full bg-bg-2 px-3 py-1 font-mono text-[11px] text-muted">
                  {s}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3 lg:mt-auto lg:pt-8">
              <Magnetic strength={0.25}>
                <Link
                  href={caseStudy}
                  onClick={openCase}
                  className="group flex h-12 items-center gap-3 rounded-full bg-fg pl-6 pr-2 text-sm font-medium text-bg"
                >
                  <RollText>Read case study</RollText>
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-accent-fg transition-transform duration-500 group-hover:rotate-45">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </Link>
              </Magnetic>
              {project.live && (
                <Magnetic strength={0.25}>
                  <a
                    href={project.live}
                    target="_blank"
                    rel="noopener"
                    className="group flex h-12 items-center gap-2 rounded-full border border-line-strong px-5 text-sm font-medium transition-colors hover:border-fg"
                  >
                    <RollText>Live site</RollText>
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-500 group-hover:rotate-45" />
                  </a>
                </Magnetic>
              )}
              {project.code && (
                <Magnetic strength={0.25}>
                  <a
                    href={project.code}
                    target="_blank"
                    rel="noopener"
                    className="flex h-12 items-center gap-2 rounded-full border border-line-strong px-5 text-sm font-medium transition-colors hover:border-fg"
                  >
                    <GitHub className="h-4 w-4" />
                    <RollText>Source</RollText>
                  </a>
                </Magnetic>
              )}
            </div>
          </div>

          <div className="lg:col-span-7" style={{ perspective: 1400 }}>
            <MotionLink
              href={caseStudy}
              onClick={openCase}
              data-cursor="Case study"
              aria-label={`Read the ${project.name} case study`}
              onPointerMove={onMove}
              onPointerLeave={reset}
              style={{ rotateX: srx, rotateY: sry, transformStyle: "preserve-3d" }}
              className="group relative block overflow-hidden rounded-2xl border border-line bg-bg-2 shadow-2xl"
            >
              <FrameBar url={project.live ?? ""} />
              <div ref={shot} className="relative aspect-[16/10] overflow-hidden">
                <motion.div className="absolute inset-0" style={{ scale: imgScale, y: imgY }}>
                  <Shot name={project.image} themed={!!getCaseStudy(project.slug)?.shot.themed} alt={`${project.name} screenshot`} video />
                </motion.div>
              </div>
              {/* Outside the screenshot box, so the glare never travels with the page transition. */}
              <motion.div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: glare }} />
            </MotionLink>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              {project.highlights.map((h) => (
                <li key={h} className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-accent" />
                  {h}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </motion.article>
    </div>
  );
}

/* ───────────────────────── More work (spotlight grid) ───────────────────────── */

function MoreWork({ github }: { github: Pulse | null }) {
  return (
    <div className="mx-auto mt-24 max-w-[1400px] px-2 md:mt-32 md:px-4 stack:mt-4">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
          <h3 className="text-3xl font-semibold tracking-[-0.04em] md:text-5xl">
            More from the <span className="font-serif font-normal italic">workshop</span>
          </h3>
          <a
            href={profile.github}
            target="_blank"
            rel="noopener"
            className="group flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted hover:text-fg"
          >
            <GitHub className="h-4 w-4" />
            <ScrambleText>All repositories</ScrambleText>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:rotate-45" />
          </a>
        </div>
      </Reveal>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {moreWork.map((w, i) => (
          <WorkCard key={w.name} work={w} index={i} />
        ))}
      </div>
      {github && <GitHubPulse data={github} />}
    </div>
  );
}

function WorkCard({ work, index }: { work: Work; index: number }) {
  const mx = useMotionValue(-500);
  const my = useMotionValue(-500);
  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${mx}px ${my}px, var(--accent-soft), transparent 70%)`;
  const border = useMotionTemplate`radial-gradient(300px circle at ${mx}px ${my}px, var(--accent), transparent 70%)`;

  return (
    <motion.a
      href={work.code}
      target="_blank"
      rel="noopener"
      data-cursor="Code"
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.9, ease: EASE, delay: (index % 2) * 0.1 }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(e.clientX - r.left);
        my.set(e.clientY - r.top);
      }}
      onPointerLeave={() => {
        mx.set(-500);
        my.set(-500);
      }}
      className="group relative block overflow-hidden rounded-3xl p-px"
    >
      <motion.div aria-hidden className="absolute inset-0 rounded-3xl bg-line" />
      <motion.div aria-hidden className="absolute inset-0 rounded-3xl" style={{ background: border }} />
      <div className="relative flex h-full flex-col rounded-[calc(1.5rem-1px)] bg-card p-7 md:p-8">
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ background: spotlight }} />
        <div className="relative flex flex-col-reverse items-start gap-5 sm:flex-row sm:justify-between sm:gap-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{work.kind}</p>
            <h4 className="mt-3 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">{work.name}</h4>
          </div>
          <Glyph kind={work.glyph} />
        </div>
        <p className="relative mt-5 text-[15px] leading-relaxed text-muted">{work.description}</p>
        <div className="relative mt-8 flex items-end justify-between gap-4 pt-2 md:mt-auto">
          <ul className="flex flex-wrap gap-1.5">
            {work.stack.map((s) => (
              <li key={s} className="rounded-full border border-line px-2.5 py-1 font-mono text-[10.5px] text-muted">
                {s}
              </li>
            ))}
          </ul>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line-strong transition-all duration-500 group-hover:rotate-45 group-hover:border-accent group-hover:bg-accent group-hover:text-accent-fg">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </motion.a>
  );
}

/** Small looping illustrations, one per project. */
function Glyph({ kind }: { kind: Work["glyph"] }) {
  const box = "relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-bg-2";

  if (kind === "kron") {
    // events streaming through a pipeline, one gets flagged
    return (
      <div className={box} aria-hidden>
        {[0, 1, 2].map((row) => (
          <div key={row} className="absolute left-0 right-0" style={{ top: 14 + row * 16 }}>
            <div className="absolute inset-x-2 top-[3px] h-px bg-line-strong" />
            {[0, 1].map((k) => (
              <motion.span
                key={k}
                className={`absolute top-0 h-[7px] w-[7px] rounded-full ${row === 1 && k === 0 ? "bg-accent" : "bg-fg/50"}`}
                initial={{ x: -10 }}
                animate={{ x: 100 }}
                transition={{ duration: 2.4 + row * 0.5, repeat: Infinity, ease: "linear", delay: k * 1.3 + row * 0.4 }}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (kind === "linkedin") {
    // lines being typed into a composer
    return (
      <div className={`${box} p-3`} aria-hidden>
        {[0.85, 0.6, 0.75].map((w, i) => (
          <motion.div
            key={i}
            className={`mb-1.5 h-[5px] origin-left rounded-full ${i === 0 ? "bg-accent" : "bg-fg/30"}`}
            style={{ width: `${w * 100}%` }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: [0, 1, 1, 0] }}
            transition={{ duration: 3.6, times: [0, 0.3, 0.85, 1], repeat: Infinity, delay: i * 0.45, ease: "easeInOut" }}
          />
        ))}
      </div>
    );
  }

  if (kind === "leave") {
    // calendar days being approved
    return (
      <div className={`${box} grid grid-cols-5 gap-1 p-2.5`} aria-hidden>
        {Array.from({ length: 10 }).map((_, i) => (
          <motion.span
            key={i}
            className="rounded-[3px] bg-fg/15"
            animate={{ backgroundColor: ["var(--line)", i % 3 === 0 ? "var(--accent)" : "var(--line-strong)", "var(--line)"] }}
            transition={{ duration: 3, repeat: Infinity, delay: i * 0.18 }}
          />
        ))}
      </div>
    );
  }

  // priority queue bars reordering
  return (
    <div className={`${box} flex items-end gap-1.5 px-3 pb-2.5`} aria-hidden>
      {[0.9, 0.55, 0.75, 0.35, 0.6].map((h, i) => (
        <motion.span
          key={i}
          className={`w-full rounded-t-[3px] ${i === 0 ? "bg-accent" : "bg-fg/30"}`}
          animate={{ height: [`${h * 70}%`, `${(1 - h + 0.25) * 70}%`, `${h * 70}%`] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut", delay: i * 0.15 }}
        />
      ))}
    </div>
  );
}
