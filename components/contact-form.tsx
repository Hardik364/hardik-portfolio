"use client";

import { AnimatePresence, motion, useAnimate } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { CONTACT_BUDGETS, CONTACT_TYPES, profile } from "@/lib/data";
import { play } from "@/lib/sound";
import { ArrowUpRight } from "./icons";
import { EASE, Magnetic, RollText } from "./motion";

type Fields = { type: string; budget: string; name: string; email: string; message: string };
type FieldErrors = Partial<Record<keyof Fields, string>>;
type Problem = "not-configured" | "rate-limited" | "send-failed" | "network";

const EMPTY: Fields = { type: "", budget: "", name: "", email: "", message: "" };
const MAX_MESSAGE = 5000;

function validate(f: Fields): FieldErrors {
  const e: FieldErrors = {};
  if (!f.type) e.type = "Pick what this is about.";
  if (!f.name.trim()) e.name = "Please tell me your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = "That email doesn't look right.";
  if (f.message.trim().length < 10) e.message = "A little more detail, please — at least 10 characters.";
  return e;
}

const PROBLEM_TEXT: Record<Problem, string> = {
  "not-configured": "The form isn't connected yet — but your message isn't lost.",
  "rate-limited": "That's a lot of messages in a short time. Please wait a few minutes.",
  "send-failed": "Something went wrong sending that.",
  network: "Couldn't reach the server — check your connection.",
};

export function ContactForm() {
  const uid = useId();
  const started = useRef(0);
  const honeypot = useRef<HTMLInputElement>(null);
  const [scope, animate] = useAnimate<HTMLFormElement>();
  const [f, setF] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [problem, setProblem] = useState<Problem | null>(null);

  useEffect(() => {
    started.current = Date.now();
  }, []);

  const set = (k: keyof Fields, v: string) => {
    setF((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const shake = () => {
    if (scope.current) animate(scope.current, { x: [0, -10, 9, -6, 4, 0] }, { duration: 0.45, ease: "easeOut" });
  };

  const focusFirst = (e: FieldErrors) => {
    const first = (["type", "name", "email", "message"] as const).find((k) => e[k]);
    if (!first) return;
    const el = scope.current?.querySelector<HTMLElement>(first === "type" ? `input[name="${uid}-type"]` : `#${CSS.escape(`${uid}-${first}`)}`);
    el?.focus();
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (status === "sending") return;
    const e = validate(f);
    setErrors(e);
    if (Object.keys(e).length) {
      shake();
      focusFirst(e);
      return;
    }
    setStatus("sending");
    setProblem(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...f,
          budget: f.type === "Freelance project" ? f.budget : "",
          company: honeypot.current?.value ?? "",
          startedAt: started.current,
        }),
      });
      if (res.ok) {
        setStatus("sent");
        play("success");
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string; fields?: FieldErrors };
      setStatus("idle");
      if (res.status === 400 && body.fields) {
        setErrors(body.fields);
        shake();
        focusFirst(body.fields);
        return;
      }
      setProblem(body.error === "not-configured" ? "not-configured" : res.status === 429 ? "rate-limited" : "send-failed");
      shake();
    } catch {
      setStatus("idle");
      setProblem("network");
      shake();
    }
  };

  const reset = () => {
    setF(EMPTY);
    setErrors({});
    setProblem(null);
    setStatus("idle");
    started.current = Date.now();
  };

  // A pre-filled email, so nothing typed is lost if the form can't send.
  const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(
    `${f.type || "Hello"}${f.budget && f.type === "Freelance project" ? ` (${f.budget})` : ""} — ${f.name || "from your portfolio"}`,
  )}&body=${encodeURIComponent(f.message)}`;

  const label = "font-mono text-[11px] uppercase tracking-[0.18em] text-bg/55";
  const input = (bad?: string) =>
    `mt-2.5 w-full rounded-2xl border bg-bg/[0.04] px-5 py-4 text-base text-bg outline-none transition-[border-color,background-color] duration-300 placeholder:text-bg/30 focus:bg-bg/[0.08] ${
      bad ? "border-accent" : "border-bg/15 hover:border-bg/30 focus:border-bg/60"
    }`;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {status === "sent" ? (
        <motion.div
          key="sent"
          initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="rounded-[2rem] border border-bg/15 bg-bg/[0.04] p-8 md:p-12"
          role="status"
        >
          <svg viewBox="0 0 64 64" className="h-16 w-16 text-accent" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <motion.circle cx="32" cy="32" r="29" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: EASE }} />
            <motion.path d="m20 33 8 8 17-18" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, ease: EASE, delay: 0.55 }} />
          </svg>
          <h3 className="mt-8 text-3xl font-semibold tracking-[-0.03em] md:text-4xl">Message sent.</h3>
          <p className="mt-3 max-w-md text-bg/70">
            Thanks{f.name ? `, ${f.name.trim().split(" ")[0]}` : ""}! I usually reply within a day — keep an eye on{" "}
            <span className="text-bg">{f.email.trim()}</span>.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-8 rounded-full border border-bg/20 px-6 py-3 text-sm transition-colors hover:border-bg/60"
          >
            <RollText>Send another message</RollText>
          </button>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          ref={scope}
          onSubmit={submit}
          noValidate
          exit={{ opacity: 0, y: -16, filter: "blur(6px)" }}
          transition={{ duration: 0.4, ease: EASE }}
          className="space-y-7"
          aria-describedby={`${uid}-status`}
        >
          <fieldset>
            <legend className={label}>What&apos;s this about?</legend>
            <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-invalid={!!errors.type}>
              {CONTACT_TYPES.map((t) => (
                <Chip key={t} group={`${uid}-type`} value={t} checked={f.type === t} onChange={() => set("type", t)} pill={`${uid}-type-pill`} />
              ))}
            </div>
            <FieldError text={errors.type} />
          </fieldset>

          <AnimatePresence initial={false}>
            {f.type === "Freelance project" && (
              <motion.fieldset
                key="budget"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="overflow-hidden"
              >
                <legend className={label}>Budget (optional)</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {CONTACT_BUDGETS.map((b) => (
                    <Chip
                      key={b}
                      group={`${uid}-budget`}
                      value={b}
                      checked={f.budget === b}
                      onChange={() => set("budget", f.budget === b ? "" : b)}
                      pill={`${uid}-budget-pill`}
                    />
                  ))}
                </div>
              </motion.fieldset>
            )}
          </AnimatePresence>

          <div className="grid gap-7 md:grid-cols-2 md:gap-4">
            <div>
              <label htmlFor={`${uid}-name`} className={label}>
                Your name
              </label>
              <input
                id={`${uid}-name`}
                name="name"
                autoComplete="name"
                value={f.name}
                onChange={(e) => set("name", e.target.value)}
                maxLength={100}
                placeholder="Jane Doe"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? `${uid}-name-err` : undefined}
                className={input(errors.name)}
              />
              <FieldError id={`${uid}-name-err`} text={errors.name} />
            </div>
            <div>
              <label htmlFor={`${uid}-email`} className={label}>
                Email
              </label>
              <input
                id={`${uid}-email`}
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={f.email}
                onChange={(e) => set("email", e.target.value)}
                maxLength={200}
                placeholder="jane@company.com"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? `${uid}-email-err` : undefined}
                className={input(errors.email)}
              />
              <FieldError id={`${uid}-email-err`} text={errors.email} />
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor={`${uid}-message`} className={label}>
                Message
              </label>
              <span className="font-mono text-[11px] tabular-nums text-bg/35" aria-hidden>
                {f.message.length}/{MAX_MESSAGE}
              </span>
            </div>
            <textarea
              id={`${uid}-message`}
              name="message"
              rows={5}
              value={f.message}
              onChange={(e) => set("message", e.target.value)}
              maxLength={MAX_MESSAGE}
              placeholder="What are you building, and how can I help?"
              aria-invalid={!!errors.message}
              aria-describedby={errors.message ? `${uid}-message-err` : undefined}
              className={`${input(errors.message)} resize-y leading-relaxed`}
            />
            <FieldError id={`${uid}-message-err`} text={errors.message} />
          </div>

          {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
          <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden>
            <label>
              Company
              <input ref={honeypot} name="company" tabIndex={-1} autoComplete="off" defaultValue="" />
            </label>
          </div>

          <div id={`${uid}-status`} aria-live="polite">
            <AnimatePresence initial={false}>
              {problem && (
                <motion.div
                  key={problem}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent/40 bg-accent/10 px-5 py-4 text-sm">
                    <p>{PROBLEM_TEXT[problem]}</p>
                    <a href={mailto} className="group flex items-center gap-2 font-medium text-accent">
                      <RollText>Send it by email instead</RollText>
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-500 group-hover:rotate-45" />
                    </a>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <Magnetic strength={0.3}>
              <button
                type="submit"
                disabled={status === "sending"}
                className="group flex h-16 items-center gap-4 rounded-full bg-accent pl-8 pr-2.5 text-base font-medium text-accent-fg transition-opacity disabled:opacity-80 md:h-[4.5rem] md:text-lg"
              >
                <RollText>{status === "sending" ? "Sending…" : "Send message"}</RollText>
                <span className="relative grid h-11 w-11 place-items-center rounded-full bg-accent-fg/15 md:h-12 md:w-12">
                  {status === "sending" ? (
                    <motion.span
                      className="h-5 w-5 rounded-full border-2 border-accent-fg/30 border-t-accent-fg"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                    />
                  ) : (
                    <ArrowUpRight className="h-5 w-5 transition-transform duration-500 group-hover:rotate-45" />
                  )}
                </span>
              </button>
            </Magnetic>
            <p className="max-w-[16rem] text-sm text-bg/50">I only use your email to reply. No newsletters, ever.</p>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

function Chip({
  group,
  value,
  checked,
  onChange,
  pill,
}: {
  group: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  pill: string;
}) {
  return (
    <label className="relative cursor-pointer">
      <input type="radio" name={group} value={value} checked={checked} onChange={onChange} onClick={checked ? onChange : undefined} className="peer sr-only" />
      {checked && (
        <motion.span
          layoutId={pill}
          className="absolute inset-0 rounded-full bg-accent"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
        />
      )}
      <span
        className={`relative block rounded-full border px-4 py-2 text-sm transition-colors duration-300 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent ${
          checked ? "border-transparent text-accent-fg" : "border-bg/20 text-bg/80 hover:border-bg/50 hover:text-bg"
        }`}
      >
        {value}
      </span>
    </label>
  );
}

function FieldError({ id, text }: { id?: string; text?: string }) {
  return (
    <AnimatePresence initial={false}>
      {text && (
        <motion.p
          id={id}
          key={text}
          initial={{ opacity: 0, y: -6, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -6, height: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="overflow-hidden pt-2 text-sm text-accent"
        >
          {text}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
