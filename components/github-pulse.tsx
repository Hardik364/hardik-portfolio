"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import type { GitHubPulse as Pulse } from "@/lib/github";
import { ArrowUpRight, GitHub } from "./icons";
import { Counter, EASE, ScrambleText } from "./motion";

/** GitHub's own language colours, so the bar reads like the profile it links to. */
const COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572a5",
  Rust: "#dea584",
  Java: "#b07219",
  HTML: "#e34c26",
  CSS: "#663399",
  Dart: "#00b4ab",
  Go: "#00add8",
  "C++": "#f34b7d",
  C: "#555555",
  Shell: "#89e051",
  Kotlin: "#a97bff",
  "Jupyter Notebook": "#da5b0b",
};
const colorOf = (lang: string | null) => (lang && COLORS[lang]) || "var(--muted)";

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 864e5],
  ["month", 30 * 864e5],
  ["week", 7 * 864e5],
  ["day", 864e5],
  ["hour", 36e5],
  ["minute", 6e4],
];
const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
function ago(iso: string, now: number) {
  const diff = Date.parse(iso) - now;
  if (Math.abs(diff) < 6e4) return "just now";
  for (const [unit, ms] of UNITS) {
    if (Math.abs(diff) >= ms || unit === "minute") return rtf.format(Math.round(diff / ms), unit);
  }
  return "";
}

export function GitHubPulse({ data }: { data: Pulse }) {
  // Render times against the moment the data was fetched, so the server and the first client render
  // agree; switch to the visitor's clock once hydrated.
  const [now, setNow] = useState(() => Date.parse(data.fetchedAt));
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const top = data.languages.slice(0, 5);
  const rest = data.languages.slice(5).reduce((n, l) => n + l.count, 0);
  const bars = rest ? [...top, { name: "Other", count: rest }] : top;
  const total = bars.reduce((n, l) => n + l.count, 0) || 1;
  const years = Math.max(1, Math.round((now - Date.parse(data.joined)) / (365.25 * 864e5)));
  const since = new Date(data.joined).getUTCFullYear();

  return (
    <motion.section
      aria-labelledby="gh-pulse-title"
      className="relative mt-4 overflow-hidden rounded-3xl border border-line bg-card p-7 md:p-8"
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.9, ease: EASE }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h4 id="gh-pulse-title" className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <ScrambleText on="view">Live from GitHub</ScrambleText>
          <span className="hidden text-muted/70 sm:inline">· synced {ago(data.fetchedAt, now)}</span>
        </h4>
        <a
          href={data.url}
          target="_blank"
          rel="noopener"
          className="group flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-fg"
        >
          <GitHub className="h-4 w-4" />
          <ScrambleText>{`@${data.login}`}</ScrambleText>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:rotate-45" />
        </a>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <dl className="grid grid-cols-3 gap-4">
            {[
              { k: <Counter value={data.publicRepos} />, v: "public repositories" },
              { k: <Counter value={years} suffix={years === 1 ? " yr" : " yrs"} />, v: `on GitHub, since ${since}` },
              { k: <Counter value={data.languages.length} />, v: "languages in use" },
            ].map((s) => (
              <div key={s.v}>
                <dt className="text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-none tracking-[-0.05em]">{s.k}</dt>
                <dd className="mt-2 text-xs text-muted md:text-sm">{s.v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8">
            <div
              className="flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-bg-2"
              role="img"
              aria-label={`Repositories by language: ${bars.map((l) => `${l.name} ${Math.round((l.count / total) * 100)}%`).join(", ")}`}
            >
              {bars.map((l, i) => (
                <motion.span
                  key={l.name}
                  className="h-full origin-left"
                  style={{ width: `${(l.count / total) * 100}%`, background: l.name === "Other" ? "var(--line-strong)" : colorOf(l.name) }}
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, ease: EASE, delay: 0.2 + i * 0.08 }}
                />
              ))}
            </div>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-hidden>
              {bars.map((l) => (
                <li key={l.name} className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: l.name === "Other" ? "var(--line-strong)" : colorOf(l.name) }} />
                  {l.name}
                  <span className="font-mono text-xs text-muted">{Math.round((l.count / total) * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Latest pushes</p>
          <ol className="mt-3">
            {data.latest.map((r, i) => (
              <motion.li
                key={r.name}
                className="border-t border-line last:border-b"
                initial={{ opacity: 0, x: 24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.15 + i * 0.07 }}
              >
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener"
                  className="group flex items-center justify-between gap-4 py-3.5"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: colorOf(r.language) }} aria-hidden />
                    <span className="truncate font-mono text-[13px] transition-colors group-hover:text-accent">{r.name}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3 text-xs text-muted">
                    <time dateTime={r.pushedAt}>{ago(r.pushedAt, now)}</time>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:rotate-45" />
                  </span>
                </a>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </motion.section>
  );
}
