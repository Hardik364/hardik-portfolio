"use client";

import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { useCallback } from "react";
import { flushSync } from "react-dom";
import { play } from "@/lib/sound";
import { useScrollTo } from "./providers";
import { useTransitionNav } from "./transition";

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void> };
};

/**
 * Flips between light and dark. Where the View Transitions API exists, the new theme spreads out
 * as a circle from `origin` (the screen centre by default).
 */
export function useThemeSwitch() {
  const { setTheme } = useTheme();
  return useCallback(
    (origin?: { x: number; y: number }) => {
      const root = document.documentElement;
      const next = root.classList.contains("dark") ? "light" : "dark";
      play("toggle");
      const apply = () => {
        root.classList.toggle("dark", next === "dark");
        root.classList.toggle("light", next === "light");
        root.style.colorScheme = next;
        flushSync(() => setTheme(next));
      };
      const doc = document as ViewTransitionDoc;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!doc.startViewTransition || reduce) {
        apply();
        return;
      }
      const cx = origin?.x ?? innerWidth / 2;
      const cy = origin?.y ?? innerHeight / 2;
      const radius = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy));
      doc
        .startViewTransition(apply)
        .ready.then(() => {
          root.animate(
            { clipPath: [`circle(0px at ${cx}px ${cy}px)`, `circle(${radius}px at ${cx}px ${cy}px)`] },
            { duration: 750, easing: "cubic-bezier(0.76, 0, 0.24, 1)", pseudoElement: "::view-transition-new(root)" },
          );
        })
        .catch(() => {
          /* transition skipped — the theme has still changed */
        });
    },
    [setTheme],
  );
}

/** Centre of an element, for `useThemeSwitch`. */
export function centreOf(el: Element | null | undefined) {
  if (!el) return undefined;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Scrolls to a section (or the top) on the home page; from any other page, travels back to it. */
export function useGoTo() {
  const scrollTo = useScrollTo();
  const pathname = usePathname();
  const nav = useTransitionNav();
  return (target: string | number) => {
    if (pathname === "/") scrollTo(target);
    else nav(typeof target === "number" ? "/" : `/${target}`);
  };
}
