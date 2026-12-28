"use client";

import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from "motion/react";
import { useRef, useState } from "react";
import { education, experience, marquee, profile, services, skills, stats } from "@/lib/data";
import { ContactForm } from "./contact-form";
import { ArrowUpRight, Check, Copy, Download, GitHub, LinkedIn, Mail } from "./icons";
import { setSound, useSoundOn } from "@/lib/sound";
import { Counter, EASE, Magnetic, Reveal, RollText, ScrambleText, ScrollWords, SplitReveal } from "./motion";
import { useScrollTo } from "./providers";

/* ───────────────────────── Shared heading ───────────────────────── */

export function SectionHead({ index, eyebrow, title, className }: { index: string; eyebrow: string; title: string; className?: string }) {
  return (
    <div className={className}>
      <Reveal y={16}>
        <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
          <span className="text-accent">({index})</span>
          <motion.span
            className="h-px w-10 origin-left bg-line-strong"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: EASE, delay: 0.2 }}
          />
          <ScrambleText on="view">{eyebrow}</ScrambleText>
        </p>
      </Reveal>
      <SplitReveal
        as="h2"
        text={title}
        className="mt-5 block text-[clamp(2.6rem,6.5vw,6rem)] font-semibold leading-[0.95] tracking-[-0.045em]"
      />
    </div>
  );
}

/* ───────────────────────── About + stats ───────────────────────── */

export function About() {
  return (
    <section id="about" className="relative px-5 py-28 md:px-10 md:py-40">
      <div className="mx-auto max-w-[1400px]">
        <Reveal y={16}>
          <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
            <span className="text-accent">(01)</span> <ScrambleText on="view">About</ScrambleText>
          </p>
        </Reveal>
        <ScrollWords
          text={profile.intro}
          className="mt-8 max-w-[22ch] text-[clamp(2rem,4.6vw,4.4rem)] font-medium leading-[1.05] tracking-[-0.035em] md:max-w-[26ch]"
        />

        <div className="mt-24 grid grid-cols-2 border-t border-line md:grid-cols-4">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.08} className="border-b border-line py-8 pr-4 md:border-b-0 md:border-r md:px-6 md:last:border-r-0 md:first:pl-0">
              <p className="text-[clamp(2.4rem,5vw,4.5rem)] font-semibold leading-none tracking-[-0.05em]">
                <Counter value={s.value} prefix={s.prefix} suffix={s.suffix} decimals={s.decimals} />
              </p>
              <p className="mt-3 max-w-[18ch] text-sm text-muted">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Velocity marquee ───────────────────────── */

function MarqueeRow({ items, base, outline }: { items: string[]; base: number; outline?: boolean }) {
  const x = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 400 });
  const factor = useTransform(smooth, [-1000, 0, 1000], [-4, 0, 4], { clamp: false });
  const skew = useTransform(smooth, [-2000, 0, 2000], [-6, 0, 6]);
  const dir = useRef(1);

  useAnimationFrame((_, delta) => {
    let move = dir.current * base * (delta / 1000);
    const f = factor.get();
    if (f < 0) dir.current = -1;
    else if (f > 0) dir.current = 1;
    move += dir.current * move * Math.abs(f);
    x.set(wrap(-50, 0, x.get() + move));
  });

  const xp = useTransform(x, (v) => `${v}%`);
  const list = [...items, ...items];

  return (
    <motion.div className="flex whitespace-nowrap" style={{ x: xp, skewX: skew }}>
      {list.map((t, i) => (
        <span key={i} className="flex items-center">
          <span className={`px-6 text-[clamp(2.4rem,6vw,5.5rem)] font-semibold tracking-[-0.04em] md:px-10 ${outline ? "text-outline" : ""}`}>
            {t}
          </span>
          <span className="h-3 w-3 rounded-full bg-accent md:h-4 md:w-4" />
        </span>
      ))}
    </motion.div>
  );
}

export function Marquee() {
  const half = Math.ceil(marquee.length / 2);
  return (
    <section aria-label="Technologies" className="mask-fade-x relative space-y-2 overflow-hidden border-y border-line py-8">
      <MarqueeRow items={marquee.slice(0, half)} base={-2.2} />
      <MarqueeRow items={marquee.slice(half)} base={2.2} outline />
    </section>
  );
}

/* ───────────────────────── Experience ───────────────────────── */

export function Experience() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.7", "end 0.6"] });
  const line = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <section id="experience" className="relative px-5 py-28 md:px-10 md:py-40">
      <div className="mx-auto grid max-w-[1400px] gap-16 md:grid-cols-12">
        <div className="md:col-span-4">
          <div className="md:sticky md:top-32">
            <SectionHead index="03" eyebrow="Experience" title="Where I've shipped" />
            <Reveal delay={0.2}>
              <p className="mt-6 max-w-xs text-muted">
                Two AI startups, two sides of the work: building real-time voice systems, and making sure
                production software doesn&apos;t break.
              </p>
            </Reveal>
          </div>
        </div>

        <div ref={ref} className="relative md:col-span-8">
          <div className="absolute left-[7px] top-2 h-full w-px bg-line" aria-hidden />
          <motion.div className="absolute left-[7px] top-2 h-full w-px origin-top bg-accent" style={{ scaleY: line }} aria-hidden />

          <div className="space-y-24">
            {experience.map((role, i) => (
              <article key={role.company} className="relative pl-12">
                <motion.span
                  className="absolute left-0 top-2 grid h-[15px] w-[15px] place-items-center rounded-full border border-accent bg-bg"
                  initial={{ scale: 0 }}
                  whileInView={{ scale: 1 }}
                  viewport={{ once: true, margin: "0px 0px -30% 0px" }}
                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                >
                  <span className="h-[5px] w-[5px] rounded-full bg-accent" />
                </motion.span>

                <Reveal y={20}>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                    <span>{role.period}</span>
                    <span className="h-px w-6 bg-line-strong" />
                    <span>{role.place}</span>
                    {i === 0 && <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">Latest</span>}
                  </div>
                </Reveal>

                <a
                  href={role.url}
                  target="_blank"
                  rel="noopener"
                  data-cursor="Visit"
                  className="group mt-4 inline-flex items-start gap-3"
                >
                  <SplitReveal
                    text={role.company}
                    by="char"
                    className="text-[clamp(2.6rem,6vw,5.2rem)] font-semibold leading-none tracking-[-0.05em] transition-colors duration-500 group-hover:text-accent"
                  />
                  <span className="mt-2 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line-strong transition-all duration-500 group-hover:rotate-45 group-hover:border-accent group-hover:bg-accent group-hover:text-accent-fg md:mt-4">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </a>

                <Reveal delay={0.1}>
                  <p className="mt-3 text-xl font-medium tracking-tight">{role.title}</p>
                  <p className="mt-1 text-muted">
                    {role.blurb}{" "}
                    <a href={role.url} target="_blank" rel="noopener" className="text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent">
                      {role.domain}
                    </a>
                  </p>
                </Reveal>

                <ul className="mt-8 space-y-4">
                  {role.points.map((p, j) => (
                    <motion.li
                      key={j}
                      className="flex gap-4 text-[15px] leading-relaxed"
                      initial={{ opacity: 0, x: 30 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
                      transition={{ duration: 0.8, ease: EASE, delay: j * 0.08 }}
                    >
                      <span className="mt-[0.7em] h-px w-4 shrink-0 bg-accent" />
                      <span className="text-fg/85">{p}</span>
                    </motion.li>
                  ))}
                </ul>

                <div className="mt-8 flex flex-wrap gap-2">
                  {role.tags.map((t, j) => (
                    <motion.span
                      key={t}
                      className="rounded-full border border-line px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted"
                      initial={{ opacity: 0, scale: 0.8 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.5, ease: EASE, delay: 0.2 + j * 0.05 }}
                    >
                      {t}
                    </motion.span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Services ───────────────────────── */

export function Services() {
  const [active, setActive] = useState<number | null>(null);
  return (
    <section id="services" className="relative px-5 py-28 md:px-10 md:py-40">
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <SectionHead index="04" eyebrow="For clients & teams" title="How I can help" />
          <Reveal delay={0.15}>
            <p className="max-w-sm text-muted">
              Hiring for a role or need something built? These are the problems I&apos;m best at solving —
              and I&apos;ll test the result before you see it.
            </p>
          </Reveal>
        </div>

        <ul className="mt-16 border-t border-line" onMouseLeave={() => setActive(null)}>
          {services.map((s, i) => (
            <motion.li
              key={s.title}
              className="relative overflow-hidden border-b border-line"
              onMouseEnter={() => setActive(i)}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "0px 0px -10% 0px" }}
              transition={{ duration: 0.9, ease: EASE, delay: i * 0.07 }}
            >
              <motion.div
                aria-hidden
                className="absolute inset-0 origin-bottom bg-fg"
                initial={false}
                animate={{ scaleY: active === i ? 1 : 0 }}
                transition={{ duration: 0.6, ease: EASE }}
              />
              <div
                className={`relative grid gap-4 py-8 transition-colors duration-500 md:grid-cols-12 md:items-center md:py-10 ${
                  active === i ? "text-bg" : ""
                }`}
              >
                <span className={`font-mono text-sm md:col-span-1 md:pl-4 ${active === i ? "text-accent" : "text-muted"}`}>
                  0{i + 1}
                </span>
                <h3 className="text-[clamp(1.8rem,4vw,3.4rem)] font-semibold leading-none tracking-[-0.04em] md:col-span-6">
                  <motion.span className="inline-block" animate={{ x: active === i ? 16 : 0 }} transition={{ duration: 0.6, ease: EASE }}>
                    {s.title}
                  </motion.span>
                </h3>
                <p className={`max-w-md text-[15px] leading-relaxed md:col-span-4 ${active === i ? "text-bg/75" : "text-muted"}`}>
                  {s.body}
                </p>
                <span className="hidden justify-end md:col-span-1 md:flex md:pr-4">
                  <motion.span animate={{ rotate: active === i ? 45 : 0 }} transition={{ duration: 0.6, ease: EASE }}>
                    <ArrowUpRight className="h-7 w-7" />
                  </motion.span>
                </span>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────── Skills + education ───────────────────────── */

/** The accent tile takes whatever the skill groups leave of the last row (2 columns, then 4). */
const LAST_TILE = [
  ["sm:col-span-2", "sm:col-span-1"][skills.length % 2],
  ["lg:col-span-4", "lg:col-span-3", "lg:col-span-2", "lg:col-span-1"][skills.length % 4],
].join(" ");

export function Skills() {
  return (
    <section id="skills" className="relative px-5 py-28 md:px-10 md:py-40">
      <div className="mx-auto max-w-[1400px]">
        <SectionHead index="05" eyebrow="Toolkit" title="What I work with" />

        <div className="mt-16 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {skills.map((g, i) => (
            <motion.div
              key={g.group}
              className="group relative bg-bg p-7 transition-colors duration-500 hover:bg-card"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, margin: "0px 0px -10% 0px" }}
              transition={{ duration: 0.8, delay: i * 0.06 }}
            >
              <p className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                {g.group}
                <span className="text-accent opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                  {String(g.items.length).padStart(2, "0")}
                </span>
              </p>
              <ul className="mt-6 flex flex-wrap gap-2">
                {g.items.map((s, j) => (
                  <motion.li
                    key={s}
                    className="rounded-full border border-line bg-card px-3.5 py-1.5 text-sm transition-colors duration-300 hover:border-accent hover:text-accent"
                    initial={{ opacity: 0, y: 14, scale: 0.9 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    whileHover={{ y: -3 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, ease: EASE, delay: 0.15 + i * 0.05 + j * 0.04 }}
                  >
                    {s}
                  </motion.li>
                ))}
              </ul>
              {g.note && <p className="mt-5 text-sm text-muted">{g.note}</p>}
            </motion.div>
          ))}
          <motion.div
            className={`relative flex flex-col justify-between overflow-hidden bg-accent p-7 text-accent-fg ${LAST_TILE}`}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] opacity-80">Always</p>
            <p className="mt-6 font-serif text-3xl italic leading-tight">
              Quick to pick up whatever stack the job needs.
            </p>
          </motion.div>
        </div>

        <div className="mt-24 grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <Reveal y={16}>
              <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
                <span className="text-accent">(06)</span> <ScrambleText on="view">Education</ScrambleText>
              </p>
            </Reveal>
          </div>
          <div className="md:col-span-8">
            {education.map((e, i) => (
              <Reveal key={e.school} delay={i * 0.1}>
                <div className="group grid gap-2 border-t border-line py-7 transition-colors last:border-b sm:grid-cols-[1fr_auto] sm:items-baseline">
                  <div>
                    <h3 className="text-2xl font-semibold tracking-tight transition-transform duration-500 group-hover:translate-x-2 md:text-3xl">
                      {e.school}
                    </h3>
                    <p className="mt-1 text-muted">{e.degree}</p>
                  </div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted sm:text-right">
                    {e.period}
                    <br />
                    {e.place}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Contact + footer ───────────────────────── */

export function Contact() {
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const radius = useTransform(scrollYProgress, [0, 0.6], [80, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.6], [0.92, 1]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  const socials = [
    { label: "Email", value: profile.email, href: `mailto:${profile.email}`, icon: Mail },
    { label: "LinkedIn", value: `in/${profile.linkedinHandle}`, href: profile.linkedin, icon: LinkedIn },
    { label: "GitHub", value: `@${profile.githubHandle}`, href: profile.github, icon: GitHub },
    { label: "Resume", value: "Download PDF", href: profile.resume, icon: Download },
  ];

  return (
    <section ref={ref} id="contact" className="relative px-2 pb-2 md:px-3 md:pb-3">
      <motion.div
        className="relative overflow-hidden bg-fg px-5 pb-10 pt-28 text-bg md:px-10 md:pt-40"
        style={{ borderRadius: radius, scale }}
      >
        <div className="pointer-events-none absolute -right-40 -top-40 h-[36rem] w-[36rem] rounded-full bg-accent/25 blur-[120px]" aria-hidden />
        <div className="relative mx-auto max-w-[1400px]">
          <Reveal y={16}>
            <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-bg/60">
              <span className="text-accent">(07)</span> <ScrambleText on="view">Contact</ScrambleText>
            </p>
          </Reveal>

          <h2 className="mt-8 text-[clamp(3.2rem,11vw,11rem)] font-semibold leading-[0.88] tracking-[-0.055em]">
            <SplitReveal text="Let's build" by="char" className="block" />
            <span className="block">
              <SplitReveal text="something" by="char" delay={0.25} className="font-serif font-normal italic tracking-[-0.03em] text-accent" />{" "}
              <SplitReveal text="great." by="char" delay={0.5} />
            </span>
          </h2>

          <div className="mt-16 grid gap-16 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <Reveal>
                <p className="max-w-md text-lg text-bg/70">
                  Have a project, a role or an idea? Send a note — I usually reply within a day.
                </p>
              </Reveal>
              <Reveal delay={0.1} className="mt-10">
                <ContactForm />
              </Reveal>
            </div>

            <div className="lg:col-span-5 lg:pl-8">
              <Reveal>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-bg/50">Or reach me directly</p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    onClick={copy}
                    className="relative flex h-14 items-center gap-3 overflow-hidden rounded-full border border-bg/20 px-6 text-sm transition-colors hover:border-bg/60"
                    aria-label="Copy email address"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={copied ? "y" : "n"}
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -20, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="flex items-center gap-2"
                      >
                        {copied ? <Check className="h-4 w-4 text-accent" /> : <Copy className="h-4 w-4" />}
                        {copied ? "Copied!" : "Copy email"}
                      </motion.span>
                    </AnimatePresence>
                  </button>
                  {profile.booking && (
                    <Magnetic strength={0.25}>
                      <a
                        href={profile.booking}
                        target="_blank"
                        rel="noopener"
                        className="group flex h-14 items-center gap-3 rounded-full bg-bg pl-6 pr-2 text-sm font-medium text-fg"
                      >
                        <RollText>Book a 15-min call</RollText>
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-accent text-accent-fg transition-transform duration-500 group-hover:rotate-45">
                          <ArrowUpRight className="h-4 w-4" />
                        </span>
                      </a>
                    </Magnetic>
                  )}
                </div>
              </Reveal>

              <ul className="mt-10">
                {socials.map((s, i) => (
                  <motion.li
                    key={s.label}
                    className="border-t border-bg/15 last:border-b"
                    initial={{ opacity: 0, x: 40 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: EASE, delay: i * 0.08 }}
                  >
                    <a
                      href={s.href}
                      target={s.href.startsWith("mailto") ? undefined : "_blank"}
                      rel="noopener"
                      className="group flex items-center justify-between py-5 transition-colors hover:text-accent"
                    >
                      <span className="flex items-center gap-4">
                        <s.icon className="h-5 w-5 transition-transform duration-500 group-hover:scale-110" />
                        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-bg/50 group-hover:text-accent/80">
                          <ScrambleText>{s.label}</ScrambleText>
                        </span>
                      </span>
                      <span className="flex items-center gap-3 text-sm md:text-base">
                        <span className="transition-transform duration-500 group-hover:-translate-x-2">{s.value}</span>
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-500 group-hover:rotate-45" />
                      </span>
                    </a>
                  </motion.li>
                ))}
              </ul>
            </div>
          </div>

          <Footer />
        </div>
      </motion.div>
    </section>
  );
}

export function Footer() {
  const scrollTo = useScrollTo();
  return (
    <footer className="mt-28 flex flex-col gap-6 border-t border-bg/15 pt-8 font-mono text-[11px] uppercase tracking-[0.18em] text-bg/50 md:flex-row md:items-center md:justify-between">
      <span>© {new Date().getFullYear()} Hardik Bajaj</span>
      <span>Designed &amp; built by me · Next.js + Motion</span>
      <span className="flex items-center gap-8">
        <SoundToggle />
        <button onClick={() => scrollTo(0)} className="group flex items-center gap-2 text-left uppercase hover:text-bg">
          <RollText>Back to top</RollText>
          <ArrowUpRight className="h-3.5 w-3.5 -rotate-45 transition-transform duration-500 group-hover:-translate-y-1" />
        </button>
      </span>
    </footer>
  );
}

/** Opt-in UI sounds. The bars dance while sound is on. */
function SoundToggle() {
  const on = useSoundOn();
  return (
    <button onClick={() => setSound(!on)} aria-pressed={on} className="group flex items-center gap-2.5 uppercase hover:text-bg">
      <span className="flex h-3 w-[14px] items-end justify-between" aria-hidden>
        {[0.55, 1, 0.4, 0.8].map((h, i) => (
          <motion.span
            key={i}
            className="w-[2px] rounded-full bg-current"
            initial={false}
            animate={on ? { height: [`${h * 100}%`, `${(1.15 - h) * 100}%`, `${h * 100}%`] } : { height: "22%" }}
            transition={on ? { duration: 0.8 + i * 0.17, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }}
          />
        ))}
      </span>
      Sound
      <span aria-hidden className={on ? "text-accent" : undefined}>{on ? "On" : "Off"}</span>
    </button>
  );
}
