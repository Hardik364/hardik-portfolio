"use client";

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export const EASE = [0.16, 1, 0.3, 1] as const;

/** Text that rises word-by-word (or letter-by-letter) out of a mask when it enters the viewport. */
export function SplitReveal({
  text,
  by = "word",
  className,
  delay = 0,
  stagger,
  once = true,
  as: Tag = "span",
}: {
  text: string;
  by?: "word" | "char";
  className?: string;
  delay?: number;
  stagger?: number;
  once?: boolean;
  as?: "span" | "h1" | "h2" | "h3" | "p";
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once, margin: "0px 0px -10% 0px" });
  const words = text.split(" ");
  const step = stagger ?? (by === "char" ? 0.03 : 0.06);
  let i = 0;
  const MotionTag = motion[Tag] as typeof motion.span;

  return (
    <MotionTag ref={ref as never} className={className} aria-label={text}>
      {words.map((word, w) => (
        <span key={w} aria-hidden className="inline-block whitespace-nowrap">
          {(by === "char" ? word.split("") : [word]).map((piece, p) => {
            const d = delay + i++ * step;
            return (
              <span key={p} className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom">
                <motion.span
                  className="inline-block will-change-transform"
                  initial={{ y: "110%", rotate: by === "char" ? 6 : 3 }}
                  animate={inView ? { y: "0%", rotate: 0 } : { y: "110%", rotate: 3 }}
                  transition={{ duration: 0.9, ease: EASE, delay: d }}
                >
                  {piece}
                </motion.span>
              </span>
            );
          })}
          {w < words.length - 1 && " "}
        </span>
      ))}
    </MotionTag>
  );
}

/** Generic fade + lift reveal. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 40,
  once = true,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  once?: boolean;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 1, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Pulls its child toward the pointer, then springs back. */
export function Magnetic({
  children,
  strength = 0.35,
  className,
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 15, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 15, mass: 0.4 });

  return (
    <motion.div
      ref={ref}
      className={`inline-block ${className ?? ""}`}
      style={{ x: sx, y: sy }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/** Number that counts up when it scrolls into view. */
export function Counter({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, {
      duration: 2.2,
      ease: EASE,
      onUpdate: (v) => setDisplay(v),
    });
    return () => controls.stop();
  }, [inView, value]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {display.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

/** A paragraph whose words light up one by one as it scrolls through the viewport. */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = text.split(" ");
  return (
    <p ref={ref} className={className} aria-label={text}>
      {words.map((word, i) => {
        const start = i / words.length;
        const end = start + 1 / words.length;
        return <Word key={i} progress={scrollYProgress} range={[start, end]}>{word}</Word>;
      })}
    </p>
  );
}

function Word({
  children,
  progress,
  range,
}: {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  const y = useTransform(progress, range, [6, 0]);
  return (
    <span aria-hidden className="relative mr-[0.25em] inline-block">
      <motion.span style={{ opacity, y }} className="inline-block">
        {children}
      </motion.span>
    </span>
  );
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+/<>=";

/**
 * Monospace label that decodes itself from random glyphs — when its link or button is hovered or
 * focused (`on="hover"`), or once when it scrolls into view (`on="view"`). Only for monospace text,
 * so the width never jumps. Screen readers get the plain label.
 */
export function ScrambleText({
  children,
  on = "hover",
  className,
}: {
  children: string;
  on?: "hover" | "view";
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    // Mutate React's own text node in place, so React keeps track of it.
    const node = el?.firstChild;
    if (!el || !node || node.nodeType !== Node.TEXT_NODE) return;
    const text = children;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;

    const run = () => {
      if (reduce.matches) return;
      cancelAnimationFrame(raf);
      const start = performance.now();
      const duration = Math.min(650, 220 + text.length * 32);
      let last = 0;
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / duration);
        // new random glyphs every ~45ms reads as "decoding"; every frame would just look noisy
        if (p < 1 && t - last < 45) {
          raf = requestAnimationFrame(tick);
          return;
        }
        last = t;
        const locked = Math.floor(p * text.length);
        let out = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          out += i < locked || ch === " " ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        node.nodeValue = out;
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    let cleanup: () => void;
    if (on === "view") {
      const io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          io.disconnect();
          run();
        },
        { rootMargin: "0px 0px -10% 0px" },
      );
      io.observe(el);
      cleanup = () => io.disconnect();
    } else {
      const host = el.closest<HTMLElement>("a, button") ?? el;
      const onFocus = () => host.matches(":focus-visible") && run();
      host.addEventListener("pointerenter", run);
      host.addEventListener("focus", onFocus);
      cleanup = () => {
        host.removeEventListener("pointerenter", run);
        host.removeEventListener("focus", onFocus);
      };
    }
    return () => {
      cleanup();
      cancelAnimationFrame(raf);
      node.nodeValue = text;
    };
  }, [children, on]);

  return (
    <span className={`relative inline-block ${className ?? ""}`}>
      <span ref={ref} aria-hidden className="whitespace-pre">
        {children}
      </span>
      <span className="sr-only">{children}</span>
    </span>
  );
}

/** Link text that rolls up to a copy of itself on hover. */
export function RollText({ children, className }: { children: string; className?: string }) {
  return (
    <span className={`group/roll relative inline-flex overflow-hidden ${className ?? ""}`}>
      <span className="inline-block transition-transform duration-500 ease-out-expo group-hover/roll:-translate-y-full">
        {children}
      </span>
      <span
        aria-hidden
        className="absolute inset-0 inline-block translate-y-full transition-transform duration-500 ease-out-expo group-hover/roll:translate-y-0"
      >
        {children}
      </span>
    </span>
  );
}
