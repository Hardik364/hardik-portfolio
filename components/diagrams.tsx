"use client";

import { AnimatePresence, animate, motion, useInView, useMotionValue, useMotionValueEvent } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { EASE } from "./motion";

/* ───────────────────────── Architecture diagrams ───────────────────────── */

type DNode = { id: string; x: number; y: number; w: number; h: number; title: string; sub: string };
type DEdge = { id: string; d: string; label?: string; lx?: number; ly?: number; anchor?: "start" | "middle" | "end"; both?: boolean };
type Zone = { x: number; y: number; w: number; h: number; label: string };
export type DiagramSpec = { w: number; h: number; nodes: DNode[]; edges: DEdge[]; zones?: Zone[] };

export const OPENCHAT_DIAGRAM: DiagramSpec = {
  w: 800,
  h: 520,
  nodes: [
    { id: "a", x: 30, y: 40, w: 200, h: 70, title: "Student A", sub: "browser" },
    { id: "b", x: 570, y: 40, w: 200, h: 70, title: "Student B", sub: "browser" },
    { id: "web", x: 300, y: 170, w: 200, h: 70, title: "Next.js 16 app", sub: "Vercel" },
    { id: "api", x: 280, y: 300, w: 240, h: 70, title: "Express + Socket.IO", sub: "Render · PM2" },
    { id: "redis", x: 40, y: 420, w: 240, h: 70, title: "Redis", sub: "Upstash · sessions, rate limits" },
    { id: "pg", x: 520, y: 420, w: 240, h: 70, title: "PostgreSQL", sub: "Neon · accounts, channels" },
  ],
  edges: [
    { id: "a-b", d: "M230,75 L570,75", label: "WebRTC audio — peer-to-peer, encrypted", lx: 400, ly: 62, both: true },
    { id: "a-web", d: "M165,110 C165,165 230,205 300,205", label: "HTTPS", lx: 214, ly: 168 },
    { id: "b-web", d: "M635,110 C635,165 570,205 500,205", label: "HTTPS", lx: 586, ly: 168 },
    { id: "a-api", d: "M90,110 C90,270 190,335 280,335", label: "Socket.IO", lx: 112, ly: 262, both: true },
    { id: "b-api", d: "M710,110 C710,270 610,335 520,335", label: "Socket.IO", lx: 688, ly: 262, both: true },
    { id: "web-api", d: "M400,240 L400,300", label: "REST", lx: 412, ly: 274, anchor: "start" },
    { id: "api-redis", d: "M340,370 C340,400 160,390 160,420" },
    { id: "api-pg", d: "M460,370 C460,400 640,390 640,420" },
  ],
};

export const FLEX_DIAGRAM: DiagramSpec = {
  w: 800,
  h: 520,
  zones: [{ x: 20, y: 20, w: 760, h: 330, label: "IN THE BROWSER — THE CAMERA FEED NEVER LEAVES" }],
  nodes: [
    { id: "cam", x: 35, y: 80, w: 145, h: 70, title: "Webcam", sub: "frame → canvas" },
    { id: "model", x: 205, y: 80, w: 180, h: 70, title: "MoveNet Thunder", sub: "TensorFlow.js" },
    { id: "angles", x: 410, y: 80, w: 165, h: 70, title: "Joint angles", sub: "3 keypoints · atan2" },
    { id: "state", x: 600, y: 80, w: 165, h: 70, title: "Rep counter", sub: "down → up = 1 rep" },
    { id: "coach", x: 590, y: 240, w: 175, h: 70, title: "Live coaching", sub: "skeleton · cues" },
    { id: "api", x: 470, y: 410, w: 210, h: 70, title: "Express API", sub: "verifies Firebase token" },
    { id: "db", x: 100, y: 410, w: 230, h: 70, title: "MongoDB", sub: "history · challenges · board" },
  ],
  edges: [
    { id: "cam-model", d: "M180,115 L205,115" },
    { id: "model-angles", d: "M385,115 L410,115" },
    { id: "angles-state", d: "M575,115 L600,115" },
    { id: "state-coach", d: "M682,150 L682,240", label: "every frame", lx: 670, ly: 199, anchor: "end" },
    { id: "coach-api", d: "M677,310 C677,365 575,355 575,410", label: "workout summary only", lx: 640, ly: 384, anchor: "start" },
    { id: "api-db", d: "M470,445 L330,445", label: "Mongoose", lx: 400, ly: 433 },
  ],
};

/* Portrait versions for phones — same ids, so the same step `focus` lists light them up. */

export const OPENCHAT_DIAGRAM_TALL: DiagramSpec = {
  w: 400,
  h: 450,
  nodes: [
    { id: "a", x: 6, y: 10, w: 150, h: 58, title: "Student A", sub: "browser" },
    { id: "b", x: 244, y: 10, w: 150, h: 58, title: "Student B", sub: "browser" },
    { id: "web", x: 105, y: 128, w: 190, h: 58, title: "Next.js 16 app", sub: "Vercel" },
    { id: "api", x: 85, y: 246, w: 230, h: 58, title: "Express + Socket.IO", sub: "Render · PM2" },
    { id: "redis", x: 6, y: 380, w: 180, h: 58, title: "Redis", sub: "Upstash · sessions" },
    { id: "pg", x: 214, y: 380, w: 180, h: 58, title: "PostgreSQL", sub: "Neon · accounts" },
  ],
  edges: [
    { id: "a-b", d: "M156,39 L244,39", label: "P2P audio", lx: 200, ly: 29, both: true },
    { id: "a-web", d: "M110,68 C110,100 140,96 140,128" },
    { id: "b-web", d: "M290,68 C290,100 260,96 260,128" },
    { id: "a-api", d: "M40,68 C40,200 50,275 85,275", both: true },
    { id: "b-api", d: "M360,68 C360,200 350,275 315,275", both: true },
    { id: "web-api", d: "M200,186 L200,246", label: "REST", lx: 210, ly: 221, anchor: "start" },
    { id: "api-redis", d: "M150,304 C150,342 96,342 96,380" },
    { id: "api-pg", d: "M250,304 C250,342 304,342 304,380" },
  ],
};

export const FLEX_DIAGRAM_TALL: DiagramSpec = {
  w: 400,
  h: 486,
  zones: [{ x: 6, y: 6, w: 388, h: 326, label: "IN THE BROWSER — NOTHING UPLOADED" }],
  nodes: [
    { id: "cam", x: 22, y: 50, w: 168, h: 58, title: "Webcam", sub: "frame → canvas" },
    { id: "model", x: 210, y: 50, w: 168, h: 58, title: "MoveNet Thunder", sub: "TensorFlow.js" },
    { id: "angles", x: 210, y: 152, w: 168, h: 58, title: "Joint angles", sub: "3 keypoints · atan2" },
    { id: "state", x: 22, y: 152, w: 168, h: 58, title: "Rep counter", sub: "down → up = 1 rep" },
    { id: "coach", x: 22, y: 254, w: 168, h: 58, title: "Live coaching", sub: "skeleton · cues" },
    { id: "api", x: 210, y: 420, w: 168, h: 58, title: "Express API", sub: "verifies token" },
    { id: "db", x: 22, y: 420, w: 168, h: 58, title: "MongoDB", sub: "history · board" },
  ],
  edges: [
    { id: "cam-model", d: "M190,79 L210,79" },
    { id: "model-angles", d: "M294,108 L294,152" },
    { id: "angles-state", d: "M210,181 L190,181" },
    { id: "state-coach", d: "M106,210 L106,254", label: "every frame", lx: 118, ly: 237, anchor: "start" },
    { id: "coach-api", d: "M190,283 C294,283 294,350 294,420", label: "summary only", lx: 282, ly: 380, anchor: "end" },
    { id: "api-db", d: "M210,449 L190,449" },
  ],
};

export function Diagram({ spec, focus, className }: { spec: DiagramSpec; focus: string[]; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [reduce, setReduce] = useState(false);
  useEffect(() => setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  const on = (id: string) => focus.includes(id);

  return (
    <svg ref={ref} viewBox={`0 0 ${spec.w} ${spec.h}`} className={className} role="img" aria-label="Architecture diagram">
      {spec.zones?.map((z) => (
        <g key={z.label}>
          <motion.rect
            x={z.x}
            y={z.y}
            width={z.w}
            height={z.h}
            rx={24}
            fill="var(--accent-soft)"
            stroke="var(--accent)"
            strokeOpacity={0.35}
            strokeDasharray="6 6"
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : undefined}
            transition={{ duration: 1 }}
          />
          <text x={z.x + 20} y={z.y + 28} className="fill-accent font-mono" fontSize={12} letterSpacing={1.5}>
            {z.label}
          </text>
        </g>
      ))}

      {spec.edges.map((e, i) => {
        const active = on(e.id);
        const pid = `${uid}-${e.id}`;
        return (
          <g key={e.id}>
            <motion.path
              id={pid}
              d={e.d}
              fill="none"
              strokeWidth={active ? 2 : 1.25}
              strokeLinecap="round"
              className={`transition-[stroke] duration-500 ${active ? "stroke-accent" : "stroke-line-strong"}`}
              initial={{ pathLength: 0 }}
              animate={inView ? { pathLength: 1 } : undefined}
              transition={{ duration: 1.2, ease: EASE, delay: 0.3 + i * 0.08 }}
            />
            {e.label && (
              <motion.text
                x={e.lx}
                y={e.ly}
                textAnchor={e.anchor ?? "middle"}
                fontSize={13}
                className={`font-mono transition-[fill] duration-500 ${active ? "fill-accent" : "fill-muted"}`}
                style={{ paintOrder: "stroke", stroke: "var(--bg)", strokeWidth: 5, strokeLinejoin: "round" }}
                initial={{ opacity: 0 }}
                animate={inView ? { opacity: 1 } : undefined}
                transition={{ duration: 0.6, delay: 0.9 }}
              >
                {e.label}
              </motion.text>
            )}
            {active && inView && !reduce && (
              <>
                {[0, 0.6].map((offset) => (
                  <circle key={`f${offset}`} r={4} fill="var(--accent)">
                    <animateMotion dur="1.4s" begin={`${offset}s`} repeatCount="indefinite">
                      <mpath href={`#${pid}`} />
                    </animateMotion>
                  </circle>
                ))}
                {e.both && (
                  <circle r={4} fill="var(--fg)">
                    <animateMotion dur="1.4s" begin="0.3s" repeatCount="indefinite" keyPoints="1;0" keyTimes="0;1" calcMode="linear">
                      <mpath href={`#${pid}`} />
                    </animateMotion>
                  </circle>
                )}
              </>
            )}
          </g>
        );
      })}

      {spec.nodes.map((n, i) => {
        const active = on(n.id);
        return (
          <motion.g
            key={n.id}
            initial={{ opacity: 0, y: 14 }}
            animate={inView ? { opacity: active || focus.length === 0 ? 1 : 0.42, y: 0 } : undefined}
            transition={{ duration: 0.7, ease: EASE, delay: inView ? i * 0.07 : 0 }}
          >
            <rect
              x={n.x}
              y={n.y}
              width={n.w}
              height={n.h}
              rx={16}
              strokeWidth={1.5}
              className={`transition-[fill,stroke] duration-500 ${active ? "fill-accent-soft stroke-accent" : "fill-card stroke-line-strong"}`}
            />
            <text x={n.x + 18} y={n.y + n.h / 2 - 4} fontSize={17} fontWeight={600} className="fill-fg">
              {n.title}
            </text>
            <text x={n.x + 18} y={n.y + n.h / 2 + 17} fontSize={12} className="fill-muted font-mono">
              {n.sub}
            </text>
            {active && (
              <circle cx={n.x + n.w - 18} cy={n.y + 18} r={4} fill="var(--accent)">
                {!reduce && <animate attributeName="opacity" values="1;0.25;1" dur="1.2s" repeatCount="indefinite" />}
              </circle>
            )}
          </motion.g>
        );
      })}
    </svg>
  );
}

/* ───────────────────────── OpenChat: live call illustration ───────────────────────── */

function Wave({ bars = 14, delay = 0, live }: { bars?: number; delay?: number; live: boolean }) {
  return (
    <div className="flex h-10 items-center gap-[3px]" aria-hidden>
      {Array.from({ length: bars }).map((_, i) => {
        const peak = 0.3 + ((i * 7) % 10) / 14;
        return (
          <motion.span
            key={i}
            className="w-[3px] rounded-full bg-accent"
            style={{ height: "100%", originY: 0.5 }}
            initial={{ scaleY: 0.15 }}
            animate={live ? { scaleY: [0.15, peak, 0.25, Math.min(1, peak + 0.3), 0.15] } : { scaleY: 0.15 }}
            transition={live ? { duration: 1.3 + (i % 4) * 0.2, repeat: Infinity, ease: "easeInOut", delay: delay + i * 0.04 } : undefined}
          />
        );
      })}
    </div>
  );
}

function CallTimer({ running }: { running: boolean }) {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setS((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return <span className="tabular-nums">{mm}:{ss}</span>;
}

// Module-level on purpose: a component defined inside another is a new type on every render, which
// would remount the cards (replaying their entrance and resetting the timer) whenever `live` flips.
function Peer({ who, name, side, live }: { who: string; name: string; side: "l" | "r"; live: boolean }) {
  return (
    <motion.div
      className="relative z-10 w-full max-w-[15rem] rounded-3xl border border-line bg-card p-5 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)]"
      initial={{ opacity: 0, x: side === "l" ? -40 : 40 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 1, ease: EASE }}
    >
      <div className="flex items-center gap-3">
        <div className="relative grid h-12 w-12 place-items-center rounded-full bg-fg font-serif text-xl italic text-bg">
          {who}
          {live && (
            <motion.span
              className="absolute inset-0 rounded-full border-2 border-accent"
              animate={{ scale: [1, 1.45], opacity: [0.7, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut", delay: side === "l" ? 0 : 0.8 }}
            />
          )}
        </div>
        <div>
          <p className="font-medium">{name}</p>
          <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Connected
          </p>
        </div>
      </div>
      <div className="mt-5">
        <Wave live={live} delay={side === "l" ? 0 : 0.35} />
      </div>
      <div className="mt-4 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
        <span>Voice call</span>
        <CallTimer running={live} />
      </div>
    </motion.div>
  );
}

export function CallIllustration() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "0px 0px -20% 0px" });
  const [reduce, setReduce] = useState(false);
  useEffect(() => setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  const live = inView && !reduce;

  return (
    <div ref={ref} className="relative">
      <div className="relative flex flex-col items-center gap-16 md:flex-row md:justify-between md:gap-6">
        <Peer who="A" name="Student A" side="l" live={live} />

        {/* the direct line between the two browsers */}
        <div className="pointer-events-none absolute left-1/2 top-[12%] h-[76%] w-px -translate-x-1/2 md:left-[15rem] md:right-[15rem] md:top-1/2 md:h-px md:w-auto md:translate-x-0" aria-hidden>
          <div className="absolute inset-0 bg-linear-to-b from-accent/0 via-accent to-accent/0 md:bg-linear-to-r" />
          {live &&
            [0, 0.45, 0.9].map((d) => (
              <motion.span
                key={`r${d}`}
                className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 rounded-full bg-accent shadow-[0_0_12px_var(--accent)] md:left-0 md:top-1/2 md:-translate-x-0 md:-translate-y-1/2"
                animate={{ top: ["0%", "100%"], left: ["0%", "100%"] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "linear", delay: d }}
                style={{ position: "absolute" }}
              />
            ))}
        </div>

        <motion.div
          className="relative z-10 rounded-full border border-accent/40 bg-bg px-4 py-2 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-accent md:absolute md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-[calc(50%+2.2rem)]"
          initial={{ opacity: 0, scale: 0.8 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.4 }}
        >
          Peer-to-peer · DTLS-SRTP
        </motion.div>

        <Peer who="B" name="Student B" side="r" live={live} />
      </div>

      <motion.div
        className="mx-auto mt-12 flex w-fit items-center gap-3 rounded-full border border-dashed border-line-strong px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 0.8, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE, delay: 0.6 }}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
        Signaling server — set up the call, then out of the audio path
      </motion.div>
    </div>
  );
}

/* ───────────────────────── FlexItOut: squat skeleton ───────────────────────── */

type P = [number, number];
type Pose = Record<"head" | "shoulder" | "elbow" | "wrist" | "hip" | "knee" | "ankle" | "toe", P>;

// Side view, facing right. Bottom pose puts the knee at ~77°, under the app's 80° "down" threshold.
const STAND: Pose = {
  head: [200, 72], shoulder: [200, 124], elbow: [206, 178], wrist: [210, 228],
  hip: [196, 236], knee: [200, 320], ankle: [196, 400], toe: [232, 404],
};
const SQUAT: Pose = {
  head: [196, 146], shoulder: [186, 194], elbow: [238, 204], wrist: [290, 198],
  hip: [150, 300], knee: [230, 312], ankle: [196, 400], toe: [232, 404],
};
const BONES: [keyof Pose, keyof Pose][] = [
  ["shoulder", "elbow"], ["elbow", "wrist"], ["shoulder", "hip"], ["hip", "knee"], ["knee", "ankle"], ["ankle", "toe"],
];

const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Every drawable value of the skeleton at squat depth `v` (0 = standing, 1 = bottom). */
function geometry(v: number) {
  const p = Object.fromEntries(
    (Object.keys(STAND) as (keyof Pose)[]).map((k) => [k, lerp(STAND[k], SQUAT[k], v)]),
  ) as Pose;
  const angle = jointAngle(p.hip, p.knee, p.ankle);
  const a1 = Math.atan2(p.hip[1] - p.knee[1], p.hip[0] - p.knee[0]);
  const a2 = Math.atan2(p.ankle[1] - p.knee[1], p.ankle[0] - p.knee[0]);
  const r = 30;
  const s: P = [p.knee[0] + r * Math.cos(a1), p.knee[1] + r * Math.sin(a1)];
  const e: P = [p.knee[0] + r * Math.cos(a2), p.knee[1] + r * Math.sin(a2)];
  const sweep = (a2 - a1 + Math.PI * 2) % (Math.PI * 2) > Math.PI ? 0 : 1;
  return {
    p,
    angle,
    arc: `M${s[0]},${s[1]} A${r},${r} 0 0 ${sweep} ${e[0]},${e[1]}`,
    labelAt: [p.knee[0] + 22, p.knee[1] - 26] as P,
  };
}
const START = geometry(0);

/** FlexItOut's own joint-angle formula. */
function jointAngle(a: P, b: P, c: P) {
  const r = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(a[1] - b[1], a[0] - b[0]);
  let deg = Math.abs((r * 180) / Math.PI);
  if (deg > 180) deg = 360 - deg;
  return deg;
}

export function SquatIllustration() {
  const wrap = useRef<HTMLDivElement>(null);
  const inView = useInView(wrap, { margin: "0px 0px -15% 0px" });
  const t = useMotionValue(0);
  const [reps, setReps] = useState(0);
  const [phase, setPhase] = useState<"up" | "down">("up");
  const [reduce, setReduce] = useState(false);
  const last = useRef<"up" | "down">("up");
  const bones = useRef<(SVGLineElement | null)[]>([]);
  const joints = useRef<Partial<Record<keyof Pose, SVGCircleElement | null>>>({});
  const head = useRef<SVGCircleElement>(null);
  const arc = useRef<SVGPathElement>(null);
  const label = useRef<SVGTextElement>(null);

  const draw = (v: number) => {
    const { p, angle, arc: d, labelAt } = geometry(v);
    BONES.forEach(([a, b], i) => {
      const el = bones.current[i];
      if (!el) return;
      el.setAttribute("x1", String(p[a][0]));
      el.setAttribute("y1", String(p[a][1]));
      el.setAttribute("x2", String(p[b][0]));
      el.setAttribute("y2", String(p[b][1]));
    });
    (Object.keys(joints.current) as (keyof Pose)[]).forEach((k) => {
      const el = joints.current[k];
      el?.setAttribute("cx", String(p[k][0]));
      el?.setAttribute("cy", String(p[k][1]));
    });
    head.current?.setAttribute("cx", String(p.head[0]));
    head.current?.setAttribute("cy", String(p.head[1]));
    arc.current?.setAttribute("d", d);
    if (label.current) {
      label.current.textContent = `${Math.round(angle)}°`;
      label.current.setAttribute("x", String(labelAt[0]));
      label.current.setAttribute("y", String(labelAt[1]));
    }

    // FlexItOut's squat rule: below 80° is down, above 110° is up; down → up is one rep.
    const next = angle < 80 ? "down" : angle > 110 ? "up" : last.current;
    if (next !== last.current) {
      if (next === "up" && last.current === "down") setReps((n) => n + 1);
      last.current = next;
      setPhase(next);
    }
  };

  useMotionValueEvent(t, "change", draw);

  useEffect(() => {
    const r = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduce(r);
    if (r) {
      t.set(1);
      draw(1);
      return;
    }
    draw(0);
    if (!inView) return;
    const controls = animate(t, [0, 1, 1, 0, 0], {
      duration: 3.4,
      times: [0, 0.42, 0.55, 0.92, 1],
      ease: "easeInOut",
      repeat: Infinity,
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  const cue = phase === "down" ? "Good depth, now stand up" : "Good, now squat down";

  return (
    <div ref={wrap} className="relative mx-auto aspect-[400/440] w-full max-w-md overflow-hidden rounded-[2rem] border border-line bg-bg-2">
      {/* camera HUD */}
      <div className="pointer-events-none absolute inset-4 rounded-[1.4rem]" aria-hidden>
        {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-b-2 border-r-2"].map((c) => (
          <span key={c} className={`absolute h-6 w-6 border-fg/40 ${c}`} />
        ))}
      </div>
      <div className="absolute left-7 top-7 flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">
        <span className="relative flex h-2 w-2">
          {!reduce && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-60" />}
          <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
        </span>
        MoveNet · 17 keypoints
      </div>
      <div className="absolute right-7 top-6 text-right">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">Reps</p>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p
            key={reps}
            className="text-4xl font-semibold tabular-nums tracking-tight"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            {String(reps).padStart(2, "0")}
          </motion.p>
        </AnimatePresence>
      </div>

      <svg viewBox="0 0 400 440" className="absolute inset-0 h-full w-full" aria-label="Animated skeleton doing squats while the rep counter goes up">
        <line x1="120" y1="406" x2="300" y2="406" stroke="var(--line-strong)" strokeWidth={2} strokeLinecap="round" />
        {BONES.map((_, i) => (
          <line
            key={i}
            ref={(el) => {
              bones.current[i] = el;
            }}
            x1={START.p[BONES[i][0]][0]}
            y1={START.p[BONES[i][0]][1]}
            x2={START.p[BONES[i][1]][0]}
            y2={START.p[BONES[i][1]][1]}
            stroke={i >= 3 && i <= 4 ? "var(--accent)" : "var(--fg)"}
            strokeOpacity={i >= 3 && i <= 4 ? 1 : 0.75}
            strokeWidth={i >= 3 && i <= 4 ? 5 : 4}
            strokeLinecap="round"
          />
        ))}
        <circle ref={head} cx={START.p.head[0]} cy={START.p.head[1]} r={20} fill="none" stroke="var(--fg)" strokeOpacity={0.75} strokeWidth={4} />
        {(["shoulder", "elbow", "wrist", "hip", "knee", "ankle"] as (keyof Pose)[]).map((k) => (
          <circle
            key={k}
            ref={(el) => {
              joints.current[k] = el;
            }}
            cx={START.p[k][0]}
            cy={START.p[k][1]}
            r={k === "knee" ? 7 : 5.5}
            fill={k === "hip" || k === "knee" || k === "ankle" ? "var(--accent)" : "var(--bg)"}
            stroke={k === "hip" || k === "knee" || k === "ankle" ? "var(--bg)" : "var(--fg)"}
            strokeWidth={2.5}
          />
        ))}
        <path ref={arc} d={START.arc} fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeDasharray="3 4" />
        <text ref={label} x={START.labelAt[0]} y={START.labelAt[1]} fontSize={20} fontWeight={600} className="fill-accent font-mono">
          {`${Math.round(START.angle)}°`}
        </text>
      </svg>

      <div className="absolute inset-x-0 bottom-6 flex justify-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={cue}
            className="rounded-full bg-fg px-4 py-2 text-sm font-medium text-bg"
            initial={{ y: 12, opacity: 0, filter: "blur(4px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: -12, opacity: 0, filter: "blur(4px)" }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            {cue}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
