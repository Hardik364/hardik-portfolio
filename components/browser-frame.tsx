"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/** The fake browser bar shown above every product screenshot. */
export function FrameBar({ url }: { url: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-line bg-card px-4 py-3">
      <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
      <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
      <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
      <span className="ml-3 flex-1 truncate rounded-md bg-bg-2 px-3 py-1 font-mono text-[11px] text-muted">
        {url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
      </span>
    </div>
  );
}

/**
 * A product screenshot that follows the site theme when both captures exist
 * (`/projects/<name>-light.png` and `-dark.png`), otherwise the dark one.
 * `important` raises the fetch priority without forcing the hidden twin to download.
 * `video` lays the matching screen recording (`/projects/<name>-<theme>.mp4`) over it.
 */
export function Shot({
  name,
  themed,
  alt,
  sizes = "(min-width: 1024px) 55vw, 100vw",
  important = false,
  video = false,
}: {
  name: string;
  themed: boolean;
  alt: string;
  sizes?: string;
  important?: boolean;
  video?: boolean;
}) {
  const common = { alt, fill: true, sizes, fetchPriority: important ? ("high" as const) : undefined };
  return (
    <>
      {themed ? (
        <>
          <Image src={`/projects/${name}-light.png`} {...common} className="object-cover object-top dark:hidden" />
          <Image src={`/projects/${name}-dark.png`} {...common} className="hidden object-cover object-top dark:block" />
        </>
      ) : (
        <Image src={`/projects/${name}-dark.png`} {...common} className="object-cover object-top" />
      )}
      {video && <LoopVideo name={name} themed={themed} />}
    </>
  );
}

/** Runs `fn` once no page transition is in flight, so a morph never captures a half-faded video. */
function afterPageTransition(fn: () => void) {
  const root = document.documentElement;
  if (!root.classList.contains("nav-vt")) {
    fn();
    return () => {};
  }
  const mo = new MutationObserver(() => {
    if (root.classList.contains("nav-vt")) return;
    mo.disconnect();
    fn();
  });
  mo.observe(root, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
}

/**
 * A silent screen recording laid over the screenshot. It downloads and plays only while on
 * screen, fades in once it is really playing, and is skipped entirely for reduced motion or
 * Data Saver. The screenshot underneath is always there, so nothing is lost if it never plays.
 */
function LoopVideo({ name, themed }: { name: string; themed: boolean }) {
  const [on, setOn] = useState(false);
  const refs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (reduce || saveData) return;
    return afterPageTransition(() => setOn(true));
  }, []);

  useEffect(() => {
    if (!on) return;
    const videos = refs.current.filter((v): v is HTMLVideoElement => !!v);
    // The theme's hidden twin is display:none, so it never intersects — it never loads or plays.
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const v = entry.target as HTMLVideoElement;
          if (entry.isIntersecting) v.play().catch(() => {});
          else v.pause();
        }
      },
      { threshold: 0.05 },
    );
    videos.forEach((v) => io.observe(v));
    return () => {
      io.disconnect();
      videos.forEach((v) => v.pause());
    };
  }, [on]);

  if (!on) return null;
  const variants: [string, string][] = themed
    ? [
        ["light", "dark:hidden"],
        ["dark", "hidden dark:block"],
      ]
    : [["dark", ""]];

  return (
    <>
      {variants.map(([theme, cls], i) => (
        <video
          key={theme}
          ref={(el) => {
            refs.current[i] = el;
          }}
          src={`/projects/${name}-${theme}.mp4`}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden
          tabIndex={-1}
          disablePictureInPicture
          disableRemotePlayback
          onPlaying={(e) => e.currentTarget.setAttribute("data-playing", "")}
          className={`absolute inset-0 h-full w-full object-cover object-top opacity-0 transition-opacity duration-700 data-[playing]:opacity-100 ${cls}`}
        />
      ))}
    </>
  );
}
