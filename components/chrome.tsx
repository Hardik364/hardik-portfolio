"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
} from "motion/react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { play, unlockAudio, useSoundOn } from "@/lib/sound";
import { centreOf, useGoTo, useThemeSwitch } from "./actions";
import { openCommandMenu } from "./command-menu";
import { Search } from "./icons";
import { EASE, Magnetic, RollText } from "./motion";
import { useLenis } from "./providers";
import { profile } from "@/lib/data";

/* ───────────────────────── Preloader ───────────────────────── */

let introSeen = false;

/** The intro only plays once per tab — and not at all for visitors who arrive on a case study. */
export function markIntroSeen() {
  introSeen = true;
  try {
    sessionStorage.setItem("hb-loaded", "1");
  } catch {
    /* storage blocked — the intro may play again, which is fine */
  }
  document.documentElement.dataset.seen = "1";
}

/** True once the preloader has finished (immediately on repeat visits). */
export function useLoaded() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (document.documentElement.dataset.loaded === "true") {
      setLoaded(true);
      return;
    }
    const on = () => setLoaded(true);
    window.addEventListener("hb:loaded", on);
    return () => window.removeEventListener("hb:loaded", on);
  }, []);
  return loaded;
}

export function Preloader() {
  const [count, setCount] = useState(0);
  // `introSeen` is only ever true after a client-side navigation, never during hydration.
  const [done, setDone] = useState(() => introSeen);
  const lenis = useLenis();

  useEffect(() => {
    if (introSeen || sessionStorage.getItem("hb-loaded")) {
      introSeen = true;
      setDone(true);
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setDone(true);
      return;
    }
    let n = 0;
    const id = setInterval(() => {
      n = Math.min(100, n + Math.ceil(Math.random() * 9));
      setCount(n);
      if (n >= 100) {
        clearInterval(id);
        setTimeout(() => {
          markIntroSeen();
          setDone(true);
        }, 350);
      }
    }, 45);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!lenis) return;
    if (done) lenis.start();
    else lenis.stop();
  }, [done, lenis]);

  useEffect(() => {
    document.documentElement.dataset.loaded = done ? "true" : "false";
    if (done) window.dispatchEvent(new Event("hb:loaded"));
  }, [done]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          key="loader"
          data-preloader
          className="fixed inset-0 z-[100] flex flex-col justify-between bg-fg p-6 text-bg md:p-10"
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          initial={{ clipPath: "inset(0 0 0% 0)" }}
          transition={{ duration: 1.05, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="flex justify-between font-mono text-xs uppercase tracking-[0.2em] opacity-60">
            <span>Portfolio · 2026</span>
            <span>Loading</span>
          </div>
          <div className="overflow-hidden">
            <motion.p
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              transition={{ duration: 0.8, ease: EASE }}
              className="font-serif text-5xl italic md:text-7xl"
            >
              Hardik Bajaj
            </motion.p>
          </div>
          <div className="flex items-end justify-between">
            <div className="h-px w-1/2 bg-bg/20">
              <motion.div className="h-px bg-accent" style={{ width: `${count}%` }} />
            </div>
            <span className="font-sans text-7xl font-medium tabular-nums tracking-tighter md:text-[10rem] md:leading-none">
              {count}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ───────────────────────── Cursor ───────────────────────── */

export function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [hovering, setHovering] = useState(false);
  const [down, setDown] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 380, damping: 32, mass: 0.6 });
  const ry = useSpring(y, { stiffness: 380, damping: 32, mass: 0.6 });
  const pathname = usePathname();

  // The element under the pointer is gone after a page change — drop its label.
  useEffect(() => {
    setLabel(null);
    setHovering(false);
  }, [pathname]);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    setEnabled(true);
    document.documentElement.classList.add("hide-cursor");

    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const t = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-cursor], a, button");
      setHovering(!!t);
      setLabel(t?.dataset.cursor ?? null);
    };
    const press = () => setDown(true);
    const release = () => setDown(false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    return () => {
      document.documentElement.classList.remove("hide-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
    };
  }, [x, y]);

  if (!enabled) return null;
  const size = label ? 96 : hovering ? 56 : 14;

  return (
    <>
      <motion.div
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[90] flex items-center justify-center rounded-full bg-fg text-bg mix-blend-difference dark:mix-blend-normal"
        style={{ x: rx, y: ry, translateX: "-50%", translateY: "-50%" }}
        animate={{
          width: size,
          height: size,
          scale: down ? 0.8 : 1,
          backgroundColor: label ? "var(--accent)" : hovering ? "rgba(255,255,255,1)" : "var(--fg)",
        }}
        transition={{ type: "spring", stiffness: 300, damping: 24 }}
      >
        <AnimatePresence>
          {label && (
            <motion.span
              key={label}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              className="font-mono text-[11px] font-medium uppercase tracking-[0.15em] text-accent-fg"
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
}

/* ───────────────────────── Scroll progress ───────────────────────── */

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-accent"
      style={{ scaleX }}
    />
  );
}

/* ───────────────────────── Theme toggle ───────────────────────── */

export function ThemeToggle() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [spin, setSpin] = useState(0);
  const ref = useRef<HTMLButtonElement>(null);
  const switchTheme = useThemeSwitch();
  const seen = useRef<string | undefined>(undefined);
  useEffect(() => setMounted(true), []);
  const isDark = mounted && resolvedTheme === "dark";

  // Spin whenever the theme changes — from this button, the command menu or the OS.
  useEffect(() => {
    if (seen.current && resolvedTheme && seen.current !== resolvedTheme) setSpin((s) => s + 360);
    seen.current = resolvedTheme;
  }, [resolvedTheme]);

  const toggle = () => switchTheme(centreOf(ref.current));

  return (
    <button
      ref={ref}
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      data-cursor={isDark ? "Light" : "Dark"}
      className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-full border border-line-strong text-fg transition-colors hover:border-fg"
    >
      {/* Both icons are plain SVG shapes; the `dark` class on <html> picks which one shows, so the
          right icon is visible from the first paint in every browser, with or without JavaScript. */}
      <motion.span
        className="relative block h-[18px] w-[18px]"
        initial={false}
        animate={{ rotate: spin }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden
          className="absolute inset-0 h-full w-full transition-[opacity,transform] duration-500 dark:scale-50 dark:opacity-0"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="12" y1="2.5" x2="12" y2="4.5" transform={`rotate(${a} 12 12)`} />
          ))}
        </svg>
        <svg
          viewBox="0 0 24 24"
          aria-hidden
          className="absolute inset-0 h-full w-full scale-50 opacity-0 transition-[opacity,transform] duration-500 dark:scale-100 dark:opacity-100"
          fill="currentColor"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      </motion.span>
    </button>
  );
}

/* ───────────────────────── Nav ───────────────────────── */

const links = [
  { href: "#work", label: "Work" },
  { href: "#experience", label: "Experience" },
  { href: "#services", label: "Services" },
  { href: "#contact", label: "Contact" },
];

export function Nav() {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const goTo = useGoTo();
  const home = usePathname() === "/";

  useMotionValueEvent(scrollY, "change", (v) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(v > prev && v > 300 && !open);
    setScrolled(v > 40);
  });

  // On the home page links scroll; anywhere else they travel back to that section of the home page.
  const go = (href: string | number) => {
    setOpen(false);
    goTo(href);
  };

  return (
    <>
      <motion.header
        className="site-nav fixed inset-x-0 top-0 z-50"
        initial={{ y: -100 }}
        animate={{ y: hidden ? -100 : 0 }}
        transition={{ duration: 0.6, ease: EASE }}
      >
        <div
          className={`mx-auto mt-3 flex max-w-[1400px] items-center justify-between rounded-full px-4 py-2 transition-all duration-500 md:mx-6 md:px-5 xl:mx-auto ${
            scrolled
              ? "mx-3 border border-line bg-bg/70 shadow-[0_8px_30px_-12px_rgb(0_0_0/0.2)] backdrop-blur-xl"
              : "mx-3 border border-transparent"
          }`}
        >
          <button
            onClick={() => go(0)}
            className="group flex items-center gap-2.5"
            aria-label={home ? "Back to top" : "Home"}
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-fg font-serif text-lg italic text-bg transition-transform duration-500 group-hover:rotate-[360deg]">
              hb
            </span>
            <span className="hidden text-sm font-medium sm:block">
              <RollText>{profile.name}</RollText>
            </span>
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <button
                key={l.href}
                onClick={() => go(l.href)}
                className="rounded-full px-4 py-2 text-sm text-muted transition-colors hover:text-fg"
              >
                <RollText>{l.label}</RollText>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <CommandHint />
            <ThemeToggle />
            <Magnetic strength={0.25}>
              <a
                href={profile.resume}
                target="_blank"
                rel="noopener"
                className="group flex h-10 items-center gap-2 rounded-full bg-fg px-4 text-sm font-medium text-bg sm:px-5"
              >
                <RollText>Resume</RollText>
              </a>
            </Magnetic>
            <button
              onClick={() => setOpen((o) => !o)}
              className="relative grid h-10 w-10 place-items-center rounded-full bg-fg text-bg md:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              <motion.span
                className="absolute h-[1.5px] w-4 bg-bg"
                animate={open ? { rotate: 45, y: 0 } : { rotate: 0, y: -3 }}
              />
              <motion.span
                className="absolute h-[1.5px] w-4 bg-bg"
                animate={open ? { rotate: -45, y: 0 } : { rotate: 0, y: 3 }}
              />
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-40 flex flex-col justify-end bg-bg px-6 pb-10 md:hidden"
            initial={{ clipPath: "circle(0% at 92% 5%)" }}
            animate={{ clipPath: "circle(150% at 92% 5%)" }}
            exit={{ clipPath: "circle(0% at 92% 5%)" }}
            transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
          >
            <ul className="space-y-1">
              {links.map((l, i) => (
                <li key={l.href} className="overflow-hidden">
                  <motion.button
                    onClick={() => go(l.href)}
                    className="font-serif text-6xl italic"
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.8, ease: EASE, delay: 0.2 + i * 0.07 }}
                  >
                    {l.label}
                  </motion.button>
                </li>
              ))}
            </ul>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="mt-10 flex gap-6 font-mono text-xs uppercase tracking-[0.18em] text-muted"
            >
              <a href={profile.github} target="_blank" rel="noopener">GitHub</a>
              <a href={profile.linkedin} target="_blank" rel="noopener">LinkedIn</a>
              <a href={profile.resume} target="_blank" rel="noopener">Resume</a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ───────────────────────── Command menu button ───────────────────────── */

function CommandHint() {
  const [mod, setMod] = useState<string | null>(null);
  useEffect(() => {
    setMod(/Mac|iPhone|iPad|iPod/.test(navigator.userAgent) ? "⌘" : "Ctrl");
  }, []);
  return (
    <button
      onClick={openCommandMenu}
      aria-label="Open the command menu"
      aria-keyshortcuts="Control+K Meta+K"
      className="hidden h-10 items-center gap-2.5 rounded-full border border-line-strong pl-3.5 pr-2 text-muted transition-colors hover:border-fg hover:text-fg lg:flex"
    >
      <Search className="h-4 w-4" />
      <span className={`flex items-center gap-1 transition-opacity duration-300 ${mod ? "opacity-100" : "opacity-0"}`} aria-hidden>
        <kbd className="grid h-6 min-w-6 place-items-center rounded-full bg-bg-2 px-1.5 font-mono text-[11px]">{mod ?? "Ctrl"}</kbd>
        <kbd className="grid h-6 min-w-6 place-items-center rounded-full bg-bg-2 font-mono text-[11px]">K</kbd>
      </span>
    </button>
  );
}

/* ───────────────────────── UI sounds ───────────────────────── */

/** While sounds are on: a soft tick when the pointer reaches a link or button, a click on press. */
export function SoundBridge() {
  const on = useSoundOn();
  useEffect(() => {
    if (!on) return;
    const target = (e: Event) => (e.target as Element | null)?.closest?.("a, button, [role=option], label") ?? null;
    let current: Element | null = null;
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const t = target(e);
      if (t && t !== current) play("hover");
      current = t;
    };
    const down = (e: PointerEvent) => {
      unlockAudio();
      if (target(e)) play("click");
    };
    const key = () => unlockAudio();
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [on]);
  return null;
}
