"use client";

import { useRouter } from "next/navigation";
import { useCallback, useLayoutEffect } from "react";
import { useLenis } from "./providers";

/*
 * Page-to-page transitions with the View Transitions API.
 *
 * `useTransitionNav()` freezes the current page, navigates, and lets the browser animate between
 * the two (see the `nav-vt` rules in globals.css). Pass `morphFrom` to have that element grow into
 * the next page's `[data-vt-target]` — e.g. a project screenshot turning into the case-study hero.
 * The name is set on the clicked element only, so nothing else on the page can get caught up in it.
 * Browsers without the API, and visitors who prefer reduced motion, get a normal navigation.
 */

let pending: (() => void) | null = null;
let seq = 0;

function settle() {
  const done = pending;
  pending = null;
  done?.();
}

type VTDocument = Document & {
  startViewTransition?: (cb: () => Promise<void>) => {
    finished: Promise<void>;
    ready: Promise<void>;
    updateCallbackDone: Promise<void>;
  };
};

export function useTransitionNav() {
  const router = useRouter();
  const lenis = useLenis();

  return useCallback(
    (href: string, { morphFrom }: { morphFrom?: HTMLElement | null } = {}) => {
      // Stop any smooth scroll still in flight, so it can't drag the next page along with it.
      if (lenis) {
        lenis.stop();
        lenis.start();
      }

      const doc = document as VTDocument;
      const samePage = new URL(href, location.href).pathname === location.pathname;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!doc.startViewTransition || reduce || samePage) {
        router.push(href);
        return;
      }

      const root = document.documentElement;
      const id = ++seq;
      root.classList.add("nav-vt");
      morphFrom?.style.setProperty("view-transition-name", "vt-shot");

      const t = doc.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            // Added after the old page is captured, so only the new page's target takes the name.
            if (morphFrom) root.classList.add("nav-vt-morph");
            pending = resolve;
            router.push(href);
            // Never keep the page frozen if the next route is slow to arrive.
            setTimeout(() => {
              if (pending === resolve) settle();
            }, 1500);
          }),
      );
      const quiet = () => {};
      t.ready.catch(quiet);
      t.updateCallbackDone.catch(quiet);
      t.finished
        .catch(quiet)
        .finally(() => {
          morphFrom?.style.removeProperty("view-transition-name");
          if (id === seq) root.classList.remove("nav-vt", "nav-vt-morph");
        });
    },
    [router, lenis],
  );
}

/** Render once in every page: tells a running transition that the new page is in the DOM. */
export function TransitionReady() {
  useLayoutEffect(() => {
    settle();
  }, []);
  return null;
}

/** True for clicks that should keep the browser's default (new tab, download, …). */
export const isModifiedClick = (e: React.MouseEvent) =>
  e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;

/**
 * Builds onClick handlers for `<Link>`s that navigate with a transition. The Link keeps its real
 * href (prefetching, new-tab clicks, no-JS); a plain click is taken over.
 */
export function useTransitionLink() {
  const nav = useTransitionNav();
  return (href: string, morphFrom?: () => HTMLElement | null) => (e: React.MouseEvent) => {
    if (isModifiedClick(e)) return;
    e.preventDefault();
    nav(href, { morphFrom: morphFrom?.() });
  };
}
