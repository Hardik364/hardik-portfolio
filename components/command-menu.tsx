"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTheme } from "next-themes";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ComponentType, type SVGProps } from "react";
import { featured, profile } from "@/lib/data";
import { play, setSound, useSoundOn } from "@/lib/sound";
import { centreOf, useGoTo, useThemeSwitch } from "./actions";
import {
  ArrowUpRight,
  Check,
  Contrast,
  Copy,
  Doc,
  Download,
  Enter,
  GitHub,
  Hash,
  Home,
  LinkedIn,
  Mail,
  Search,
  Volume,
  VolumeOff,
} from "./icons";
import { useLenis } from "./providers";
import { useTransitionNav } from "./transition";

/* ── open state, shared with the nav button ── */

let isOpen = false;
let lastFocus: HTMLElement | null = null;
const subs = new Set<() => void>();

function setOpen(next: boolean) {
  if (isOpen === next) return;
  if (next) lastFocus = document.activeElement as HTMLElement | null;
  isOpen = next;
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

export const openCommandMenu = () => setOpen(true);

/* ── items ── */

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
type Group = "Go to" | "Actions" | "Links";
type Item = {
  id: string;
  group: Group;
  label: string;
  keywords?: string;
  icon: Icon;
  hint?: string;
  /**
   * `later`  — runs once the menu has closed (scrolling, page changes).
   * `now`    — runs inside the key press or click, then closes (new tabs, clipboard: browsers only
   *            allow these during a user gesture).
   * `stay`   — runs inside the gesture and keeps the menu open (theme, sound).
   */
  mode: "later" | "now" | "stay";
  run: (el: HTMLElement | null) => void;
};

const openTab = (url: string) => window.open(url, "_blank", "noopener");

export function CommandMenu() {
  const open = useSyncExternalStore(subscribe, () => isOpen, () => false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const pending = useRef<(() => void) | null>(null);
  const lenis = useLenis();
  const goTo = useGoTo();
  const nav = useTransitionNav();
  const switchTheme = useThemeSwitch();
  const sound = useSoundOn();
  const { resolvedTheme } = useTheme();
  const uid = useId();
  const optionId = (i: number) => `${uid}-opt-${i}`;
  const listId = `${uid}-list`;

  // ⌘K / Ctrl+K anywhere — except while the intro is still playing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "k") return;
      if (!isOpen && document.querySelector("[data-preloader]")) return;
      e.preventDefault();
      setOpen(!isOpen);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // While open: freeze page scrolling, and let Escape close the menu wherever focus is.
  useEffect(() => {
    if (!open) return;
    play("open");
    const html = document.documentElement;
    const overflow = html.style.overflow;
    if (lenis) lenis.stop();
    else html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      play("close");
      if (lenis) lenis.start();
      else html.style.overflow = overflow;
    };
  }, [open, lenis]);

  const isDark = resolvedTheme === "dark";

  const items = useMemo<Item[]>(
    () => [
      { id: "top", group: "Go to", label: "Home", keywords: "top start hero intro", icon: Home, hint: "Top", mode: "later", run: () => goTo(0) },
      { id: "work", group: "Go to", label: "Selected work", keywords: "projects portfolio built", icon: Hash, hint: "Section", mode: "later", run: () => goTo("#work") },
      { id: "experience", group: "Go to", label: "Experience", keywords: "jobs career marklinea sprouts internship", icon: Hash, hint: "Section", mode: "later", run: () => goTo("#experience") },
      { id: "services", group: "Go to", label: "Services", keywords: "hire freelance help clients", icon: Hash, hint: "Section", mode: "later", run: () => goTo("#services") },
      { id: "skills", group: "Go to", label: "Toolkit & education", keywords: "skills stack tech university", icon: Hash, hint: "Section", mode: "later", run: () => goTo("#skills") },
      { id: "contact", group: "Go to", label: "Contact", keywords: "message form hire email", icon: Hash, hint: "Section", mode: "later", run: () => goTo("#contact") },
      ...featured.map<Item>((p) => ({
        id: `case-${p.slug}`,
        group: "Go to",
        label: `${p.name} case study`,
        keywords: `${p.tagline} ${p.stack.join(" ")}`,
        icon: Doc,
        hint: "Case study",
        mode: "later",
        run: () => nav(`/work/${p.slug}`),
      })),
      {
        id: "theme",
        group: "Actions",
        label: isDark ? "Switch to light mode" : "Switch to dark mode",
        keywords: "theme dark light appearance colour color",
        icon: Contrast,
        mode: "stay",
        run: (el) => switchTheme(centreOf(el)),
      },
      {
        id: "copy",
        group: "Actions",
        label: copied ? "Copied to clipboard" : "Copy email address",
        keywords: `mail ${profile.email}`,
        icon: copied ? Check : Copy,
        mode: "stay",
        run: () => {
          navigator.clipboard
            .writeText(profile.email)
            .then(() => {
              setCopied(true);
              setTimeout(() => setOpen(false), 700);
            })
            .catch(() => {
              window.location.href = `mailto:${profile.email}`;
            });
        },
      },
      { id: "resume", group: "Actions", label: "Download resume", keywords: "cv pdf", icon: Download, hint: "PDF", mode: "now", run: () => openTab(profile.resume) },
      {
        id: "sound",
        group: "Actions",
        label: sound ? "Turn sounds off" : "Turn sounds on",
        keywords: "audio sfx mute volume",
        icon: sound ? Volume : VolumeOff,
        hint: sound ? "On" : "Off",
        mode: "stay",
        run: () => setSound(!sound),
      },
      { id: "github", group: "Links", label: "GitHub", keywords: profile.githubHandle, icon: GitHub, mode: "now", run: () => openTab(profile.github) },
      { id: "linkedin", group: "Links", label: "LinkedIn", keywords: profile.linkedinHandle, icon: LinkedIn, mode: "now", run: () => openTab(profile.linkedin) },
      { id: "email", group: "Links", label: "Send an email", keywords: `mail ${profile.email}`, icon: Mail, mode: "now", run: () => (window.location.href = `mailto:${profile.email}`) },
      ...featured
        .filter((p) => p.live)
        .map<Item>((p) => ({
          id: `live-${p.slug}`,
          group: "Links",
          label: `${p.name} live site`,
          keywords: "demo app open",
          icon: ArrowUpRight,
          mode: "now",
          run: () => openTab(p.live!),
        })),
    ],
    [copied, goTo, isDark, nav, sound, switchTheme],
  );

  const q = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!q) return items;
    const words = q.split(/\s+/);
    return items.filter((it) => {
      const hay = `${it.label} ${it.keywords ?? ""} ${it.group}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [items, q]);
  const current = Math.min(active, results.length - 1);

  const groups = useMemo(() => {
    const out: { name: Group; rows: { item: Item; index: number }[] }[] = [];
    results.forEach((item, index) => {
      const last = out[out.length - 1];
      if (last?.name === item.group) last.rows.push({ item, index });
      else out.push({ name: item.group, rows: [{ item, index }] });
    });
    return out;
  }, [results]);

  // Keep the highlighted row in view while moving with the keyboard.
  useEffect(() => {
    if (open) document.getElementById(optionId(current))?.scrollIntoView({ block: "nearest" });
  }, [current, open]); // optionId only depends on the stable useId value

  const select = (item: Item, el: HTMLElement | null) => {
    if (item.mode === "stay") {
      item.run(el);
      return;
    }
    if (item.mode === "now") item.run(el);
    else pending.current = () => item.run(el);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const n = results.length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (n) setActive((current + (e.key === "ArrowDown" ? 1 : -1) + n) % n);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = results[current];
      if (item) select(item, document.getElementById(optionId(current)));
    } else if (e.key === "Tab") {
      // the field is the only stop in the dialog — keep focus here
      e.preventDefault();
    }
  };

  const afterClose = () => {
    setQuery("");
    setActive(0);
    setCopied(false);
    const action = pending.current;
    pending.current = null;
    if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
    lastFocus = null;
    action?.();
  };

  return (
    <AnimatePresence onExitComplete={afterClose}>
      {open && (
        <motion.div
          key="command-menu"
          className="fixed inset-0 z-[80] flex items-start justify-center px-3 pt-[12vh] md:pt-[16vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.18 } }}
          transition={{ duration: 0.22 }}
        >
          <div className="absolute inset-0 bg-bg/60 backdrop-blur-[6px]" onClick={() => setOpen(false)} aria-hidden />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command menu"
            className="relative w-full max-w-[620px] overflow-hidden rounded-3xl border border-line-strong bg-card shadow-[0_40px_120px_-30px_rgb(0_0_0/0.55)]"
            initial={{ opacity: 0, y: -18, scale: 0.97, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          >
            <div className="flex items-center gap-3 border-b border-line px-5">
              <Search className="h-[18px] w-[18px] shrink-0 text-muted" />
              <input
                autoFocus
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-activedescendant={results[current] ? optionId(current) : undefined}
                aria-autocomplete="list"
                aria-label="Search sections, pages and actions"
                placeholder="Where to? Search or run a command…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                spellCheck={false}
                autoComplete="off"
                className="h-16 min-w-0 flex-1 bg-transparent text-[17px] text-fg outline-none placeholder:text-muted"
              />
              <button
                onClick={() => setOpen(false)}
                className="shrink-0 rounded-md border border-line px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted transition-colors hover:border-line-strong hover:text-fg"
              >
                Esc
              </button>
            </div>

            <motion.div
              id={listId}
              role="listbox"
              aria-label="Results"
              data-lenis-prevent
              layoutScroll
              className="max-h-[min(56vh,440px)] overflow-y-auto overscroll-contain p-2"
            >
              {groups.map((g, gi) => (
                <div key={g.name} role="group" aria-labelledby={`${uid}-g${gi}`}>
                  <p id={`${uid}-g${gi}`} className="px-3 pb-1.5 pt-3 font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted">
                    {g.name}
                  </p>
                  {g.rows.map(({ item, index }) => {
                    const on = index === current;
                    const external = item.mode === "now" && item.id !== "email";
                    return (
                      <div
                        key={item.id}
                        id={optionId(index)}
                        role="option"
                        aria-selected={on}
                        onPointerMove={() => index !== current && setActive(index)}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => select(item, e.currentTarget)}
                        className="relative flex cursor-pointer select-none items-center gap-3 rounded-xl px-3 py-2.5"
                      >
                        {on && (
                          <motion.span
                            layoutId={`${uid}-active`}
                            className="absolute inset-0 rounded-xl bg-fg/[0.06]"
                            transition={{ type: "spring", stiffness: 520, damping: 42 }}
                          />
                        )}
                        <span
                          className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-lg border transition-colors duration-200 ${
                            on ? "border-accent/40 bg-accent text-accent-fg" : "border-line bg-bg text-muted"
                          }`}
                        >
                          <item.icon className="h-4 w-4" />
                        </span>
                        <span className={`relative min-w-0 flex-1 truncate text-[15px] ${on ? "text-fg" : "text-fg/85"}`}>{item.label}</span>
                        {item.hint && (
                          <span className="relative hidden font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted sm:inline">{item.hint}</span>
                        )}
                        {external && <ArrowUpRight className="relative h-3.5 w-3.5 text-muted" />}
                        <Enter className={`relative h-4 w-4 shrink-0 text-muted transition-opacity duration-150 ${on ? "opacity-100" : "opacity-0"}`} />
                      </div>
                    );
                  })}
                </div>
              ))}

              {results.length === 0 && (
                <div className="px-4 py-12 text-center">
                  <p className="text-fg">Nothing matches “{query.trim()}”.</p>
                  <p className="mt-1 text-sm text-muted">
                    Try “work”, “contact” or “dark” — or{" "}
                    <a href={`mailto:${profile.email}`} className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent">
                      email me
                    </a>
                    .
                  </p>
                </div>
              )}
            </motion.div>

            <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">
              <span className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <Kbd>↑</Kbd>
                  <Kbd>↓</Kbd> Move
                </span>
                <span className="flex items-center gap-1.5">
                  <Kbd>↵</Kbd> Open
                </span>
                <span className="hidden items-center gap-1.5 sm:flex">
                  <Kbd>Esc</Kbd> Close
                </span>
              </span>
              <span className="hidden sm:inline">{profile.name}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-grid min-w-[1.6em] place-items-center rounded-[5px] border border-line bg-bg px-1 py-px font-mono text-[10px] normal-case">
      {children}
    </kbd>
  );
}
