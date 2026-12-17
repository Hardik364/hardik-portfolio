"use client";

import { useEffect, useRef, useState } from "react";
import { guideSignal } from "@/lib/speech";

/*
 * A living "voice agent" orb, drawn by one fragment shader on a single quad: a sphere whose
 * edge ripples with simplex noise, lit from a light that follows the pointer, with a rim glow
 * and faint sound rings. It "talks" in syllable-like bursts, leans toward the pointer and
 * pulses when clicked. While the voice guide (components/voice-guide.tsx) is open, it talks
 * only while the guide speaks and rests in between. It only renders while on screen and the
 * tab is visible; with reduced motion it draws one still frame, and without WebGL a CSS orb
 * stands in.
 */

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

// Simplex noise: Ian McEwan & Stefan Gustavson (webgl-noise, MIT licence).
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uRes;
uniform float uTime;
uniform float uEnergy;
uniform float uIntro;
uniform vec2 uPointer;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform float uDark;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

void main() {
  float px = 2.0 / min(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) * px;   // -1..1 across the shorter side
  float len = length(p);
  if (len > 1.0 || uIntro <= 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  float t = uTime;
  float e = uEnergy;
  vec2 dir = p / max(len, 1e-4);

  // The edge: slow swells, plus faster ripples that grow while the orb "talks".
  float swell = snoise(vec3(dir * 0.9, t * 0.2));
  float ripple = snoise(vec3(dir * 1.8 + 4.0, t * 0.85));
  float R = 0.6 * uIntro * (1.0 + 0.05 * swell + (0.012 + 0.06 * e) * ripple + 0.03 * e);
  float d = len - R;
  float inside = 1.0 - smoothstep(-1.2 * px, 1.2 * px, d);

  vec3 body = vec3(0.0);
  if (inside > 0.0) {
    // Shade it like a sphere, with the surface normal stirred by noise so it reads as liquid.
    vec2 q = p / max(R, 1e-3);
    float z = sqrt(max(0.0, 1.0 - dot(q, q)));
    vec3 n = vec3(q, z);
    float sx = snoise(vec3(q * 1.2 + uPointer * 0.3, t * 0.16));
    float sy = snoise(vec3(q * 1.2 + 9.0, t * 0.16 + 3.0));
    n = normalize(n + (0.15 + 0.14 * e) * vec3(sx, sy, 0.0));

    vec3 L = normalize(vec3(-0.45 + 0.5 * uPointer.x, 0.55 + 0.45 * uPointer.y, 0.75));
    float diff = clamp(dot(n, L), 0.0, 1.0);
    float spec = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 28.0);
    float rim = pow(1.0 - z, 2.2);

    float flow = snoise(vec3(q * 1.3 - vec2(0.0, t * 0.1), t * 0.25)) * 0.5 + 0.5;
    float shade = diff * 0.85 + (flow - 0.5) * 0.3;
    body = mix(uB, uA, smoothstep(0.0, 0.72, shade));
    body = mix(body, uC, smoothstep(0.72, 1.08, shade) * 0.6);
    body += uC * spec * 0.5;
    body += mix(uC, mix(uA, uC, 0.35), uDark) * rim * (0.22 + 0.7 * e) * mix(0.75, 1.0, uDark);
  }

  // Outside: a soft halo and faint sound rings that ride outward while it talks. Both fade out
  // well before the canvas edge, so no square boundary ever shows.
  float out_ = max(d, 0.0);
  float fadeEdge = 1.0 - smoothstep(0.72, 1.0, len);
  float halo = exp(-out_ * mix(7.0, 4.2, uDark)) * (0.18 + 0.45 * e) * (1.0 - inside) * min(uIntro, 1.0);
  float rings = sin(out_ * 34.0 - t * 5.0) * 0.5 + 0.5;
  rings = smoothstep(0.82, 1.0, rings) * exp(-out_ * 5.5) * e * 0.35 * (1.0 - inside);
  float outer = (halo + rings) * fadeEdge;

  vec3 rgb = body * inside + uA * outer;
  float a = clamp(inside + outer * 0.85, 0.0, 1.0);
  gl_FragColor = vec4(rgb, a);
}
`;

const hexToRgb = (hex: string): [number, number, number] => {
  const c = hex.trim().replace("#", "");
  const full = c.length === 3 ? c.split("").map((x) => x + x).join("") : c.slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0.94, 0.29, 0.09];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

function themeColours() {
  const root = document.documentElement;
  const dark = root.classList.contains("dark");
  const accent = getComputedStyle(root).getPropertyValue("--accent") || (dark ? "#ff6a35" : "#f04a16");
  return {
    dark,
    a: hexToRgb(accent),
    b: hexToRgb(dark ? "#6a1804" : "#b3360d"),
    c: hexToRgb(dark ? "#ffd8c2" : "#ffeadd"),
  };
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

export function VoiceOrb({ show, className }: { show: boolean; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const showRef = useRef(show);
  const [mode, setMode] = useState<"webgl" | "fallback">("webgl");

  useEffect(() => {
    showRef.current = show;
  }, [show]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) {
      setMode("fallback");
      return;
    }
    const giveUp = () => {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      setMode("fallback");
    };

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    let program: WebGLProgram;
    try {
      program = gl.createProgram()!;
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link");
    } catch {
      giveUp();
      return;
    }
    // A software renderer would draw this on the CPU and stall the page: use the CSS orb instead.
    let renderer = String(gl.getParameter(gl.RENDERER));
    if (/webkit webgl/i.test(renderer)) {
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      if (info) renderer = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    }
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) {
      gl.deleteProgram(program);
      giveUp();
      return;
    }
    gl.useProgram(program);

    // one triangle that covers the whole canvas
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uRes = u("uRes"), uTime = u("uTime"), uEnergy = u("uEnergy"), uIntro = u("uIntro");
    const uPointer = u("uPointer"), uA = u("uA"), uB = u("uB"), uC = u("uC"), uDark = u("uDark");

    const setColours = () => {
      const c = themeColours();
      gl.uniform3fv(uA, c.a);
      gl.uniform3fv(uB, c.b);
      gl.uniform3fv(uC, c.c);
      gl.uniform1f(uDark, c.dark ? 1 : 0);
    };
    setColours();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cssSize = 0;
    // A soft, glowing shape: 1.5x density is plenty. Lowered further if frames run slow.
    let density = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      cssSize = Math.min(r.width, r.height);
      canvas.width = Math.max(1, Math.round(r.width * density));
      canvas.height = Math.max(1, Math.round(r.height * density));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    resize();

    // ── state
    let phase = rand(0, 100);
    let energy = 0.1;
    let burst = 0;
    let intro = reduce ? 1 : 0;
    let introStart = -1;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, near: 0, tnear: 0 };
    const voice = { talking: false, left: 1.4, syllable: 0, level: 0.05 };
    let lastWord = 0;

    const draw = () => {
      gl.uniform1f(uTime, phase);
      gl.uniform1f(uEnergy, energy);
      gl.uniform1f(uIntro, intro);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const easeOutBack = (x: number) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);

    let raf = 0;
    let last = performance.now();
    let running = false;
    let sampled = 0;
    let sampleTime = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // Once the intro has played, check the frame rate; on a struggling GPU, draw fewer pixels.
      if (intro >= 1 && density > 0.6) {
        sampled++;
        sampleTime += dt;
        if (sampled === 45) {
          if (sampleTime / sampled > 0.024) {
            density = Math.max(0.6, density * 0.75);
            resize();
          }
          sampled = 0;
          sampleTime = 0;
        }
      }

      // A voice: phrases of quick syllables, then pauses. While the guide is open, its real voice
      // sets the phrases: a recording's loudness drives the orb directly, and otherwise each word
      // the browser reports speaking is a syllable.
      if (guideSignal.active) {
        voice.talking = guideSignal.speaking;
        voice.left = 1;
        if (guideSignal.word !== lastWord) {
          lastWord = guideSignal.word;
          voice.level = rand(0.7, 1);
          voice.syllable = rand(0.1, 0.18);
        }
      } else {
        voice.left -= dt;
        if (voice.left <= 0) {
          voice.talking = !voice.talking;
          voice.left = voice.talking ? rand(1.6, 3.4) : rand(1.4, 3.2);
        }
      }
      const heard = voice.talking ? guideSignal.loudness?.() : undefined;
      if (heard !== undefined) voice.level = 0.1 + heard * 0.9;
      else if (voice.talking) {
        voice.syllable -= dt;
        if (voice.syllable <= 0) {
          voice.level = Math.random() < 0.18 ? 0.12 : rand(0.3, 0.95);
          voice.syllable = rand(0.08, 0.22);
        }
      } else voice.level = guideSignal.active ? 0.09 + 0.04 * Math.sin(now / 520) : 0.06;

      pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 4));
      pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 4));
      pointer.near += (pointer.tnear - pointer.near) * (1 - Math.exp(-dt * 5));
      burst *= Math.exp(-dt * 2.6);

      const target = Math.min(1, voice.level * 0.7 + pointer.near * 0.3 + burst);
      energy += (target - energy) * (1 - Math.exp(-dt * 12));
      phase += dt * (0.55 + energy * 1.5);

      if (showRef.current && intro < 1) {
        if (introStart < 0) introStart = now + 450;
        const k = Math.min(1, Math.max(0, (now - introStart) / 1300));
        intro = k === 0 ? 0 : easeOutBack(k);
        if (k >= 1) intro = 1;
      }
      draw();
    };

    const start = () => {
      if (running || reduce) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    // Only animate while visible on screen and in a visible tab.
    let inView = true;
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView && document.visibilityState === "visible") start();
      else stop();
    });
    io.observe(canvas);
    const onVisibility = () => {
      if (document.visibilityState === "visible" && inView) start();
      else stop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const ro = new ResizeObserver(() => {
      resize();
      if (!running) draw();
    });
    ro.observe(canvas);

    // Repaint in the new colours when the theme changes.
    const mo = new MutationObserver(() => {
      setColours();
      if (!running) draw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const centre = () => {
      const r = canvas.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, radius: (cssSize / 2) * 0.6 };
    };
    const onMove = (e: PointerEvent) => {
      const c = centre();
      const dx = (e.clientX - c.x) / Math.max(c.radius, 1);
      const dy = (e.clientY - c.y) / Math.max(c.radius, 1);
      pointer.tx = Math.max(-1, Math.min(1, dx * 0.5));
      pointer.ty = Math.max(-1, Math.min(1, -dy * 0.5));
      pointer.tnear = Math.max(0, Math.min(1, 1.6 - Math.hypot(dx, dy) * 0.55));
    };
    const onLeave = () => {
      pointer.tx = pointer.ty = pointer.tnear = 0;
    };
    const onDown = (e: PointerEvent) => {
      const c = centre();
      if (Math.hypot(e.clientX - c.x, e.clientY - c.y) < c.radius * 1.15) burst = 0.9;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown, { passive: true });

    const onLost = (e: Event) => {
      e.preventDefault();
      stop();
      setMode("fallback");
    };
    canvas.addEventListener("webglcontextlost", onLost);

    if (reduce) draw();
    else start();

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <div className={className} data-orb={mode} aria-hidden>
      {mode === "webgl" ? (
        <canvas ref={canvasRef} className="h-full w-full" />
      ) : (
        <div className="grid h-full w-full place-items-center">
          <div
            className={`orb-fallback aspect-square w-[60%] rounded-full transition-[opacity,transform] duration-1000 ${show ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}
          />
        </div>
      )}
    </div>
  );
}
