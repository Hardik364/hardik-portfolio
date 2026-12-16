"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Check, Copy } from "./icons";
import { EASE } from "./motion";

/* A tiny JS/TS highlighter — enough for short case-study snippets, no dependency. */
const TOKEN =
  /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(const|let|var|if|else|return|await|async|function|new|try|catch|throw|true|false|null|undefined|typeof)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_$][\w$]*)(?=\s*\()/g;

function highlight(line: string) {
  const out: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(line))) {
    if (m.index > last) out.push(line.slice(last, m.index));
    const [text, comment, str, kw, num, fn] = m;
    const cls = comment ? "tok-comment" : str ? "tok-string" : kw ? "tok-keyword" : num ? "tok-number" : fn ? "tok-fn" : "";
    out.push(
      <span key={m.index} className={cls}>
        {text}
      </span>,
    );
    last = m.index + text.length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

export function CodeBlock({ source, file, caption }: { source: string; file: string; caption: string }) {
  const lines = source.split("\n");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — nothing to do */
    }
  };

  return (
    <figure className="overflow-hidden rounded-3xl border border-line bg-card shadow-[0_40px_80px_-50px_rgb(0_0_0/0.4)]">
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex shrink-0 gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-accent" />
          </span>
          <span className="truncate font-mono text-xs text-muted">{file}</span>
        </div>
        <button
          onClick={copy}
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:border-fg hover:text-fg"
          aria-label="Copy code"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={copied ? "y" : "n"}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex items-center gap-1.5"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-accent" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
      <pre className="overflow-x-auto py-5 text-[13px] leading-[1.75] md:text-sm">
        <code className="grid min-w-max font-mono">
          {lines.map((line, i) => (
            <motion.span
              key={i}
              className="flex"
              initial={{ opacity: 0, x: -12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "0px 0px -5% 0px" }}
              transition={{ duration: 0.5, ease: EASE, delay: Math.min(i * 0.025, 0.8) }}
            >
              <span className="w-12 shrink-0 select-none pr-4 text-right text-muted/50 tabular-nums">{i + 1}</span>
              <span className="pr-6">{line ? highlight(line) : " "}</span>
            </motion.span>
          ))}
        </code>
      </pre>
      <figcaption className="border-t border-line px-5 py-3.5 text-sm text-muted">{caption}</figcaption>
    </figure>
  );
}
