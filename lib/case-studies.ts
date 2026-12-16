/*
 * Case-study content. Every claim here comes from the resume, the live product pages, or the
 * public source code — keep it that way when editing.
 */

export type Step = {
  title: string;
  body: string;
  /** Diagram node and edge ids to light up while this step is on screen. */
  focus: string[];
};

export type CaseStudy = {
  slug: "openchat" | "flexitout";
  name: string;
  tagline: string;
  year: string;
  timeline: string;
  role: string;
  context: string;
  live: string;
  code?: string;
  /** Screenshot base name in /public/projects; `themed` means -light and -dark files exist. */
  shot: { name: string; themed: boolean };
  stack: string[];
  summary: string;
  challenge: string;
  goals: string[];
  stats: { value: number; prefix?: string; suffix?: string; decimals?: number; label: string }[];
  diagramTitle: string;
  steps: Step[];
  decisions: { title: string; body: string }[];
  code_sample: { lead: string; caption: string; file: string; source: string };
  infra: { name: string; role: string }[];
  /** Which bespoke animated illustration the page shows. */
  visual: { kind: "call" | "squat"; title: string; caption: string };
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "openchat",
    name: "OpenChat",
    tagline: "Peer-to-peer voice for college students",
    year: "2026",
    timeline: "Mar — Jun 2026",
    role: "Full-stack engineer — frontend, backend and deployment",
    context: "Personal product, live",
    live: "https://openchat-stell.vercel.app/signup",
    code: "https://github.com/Hardik364/Vybe",
    shot: { name: "openchat", themed: true },
    stack: ["Next.js 16", "Node.js", "Express", "Socket.IO", "WebRTC", "PostgreSQL", "Redis", "Web Push"],
    summary:
      "OpenChat matches college students into one-to-one voice calls with people who get it, then keeps the conversation going with messages and community channels. I built it end to end — the Next.js app, the real-time server and the infrastructure underneath — and it supports 1,200+ concurrent users.",
    challenge:
      "Voice is unforgiving. A chat message can arrive a second late; a call can't. OpenChat had to pair strangers, connect their browsers directly across different networks, keep calls alive when both sides renegotiate at the same moment — and feel safe enough that people actually show up.",
    goals: [
      "Real-time everything — matching, signaling and chat over one persistent connection",
      "Calls that still connect when both browsers send an offer at once",
      "Accounts people can trust: email-verified sign-up, Google sign-in, and a one-call guest mode",
      "Production-grade from day one: security headers, rate limits and a supervised server",
    ],
    stats: [
      { value: 1200, suffix: "+", label: "concurrent users supported" },
      { value: 100, prefix: "<", suffix: "ms", label: "WebSocket latency" },
      { value: 99.9, suffix: "%", decimals: 1, label: "uptime" },
      { value: 4, label: "managed services in production" },
    ],
    diagramTitle: "How a call happens",
    steps: [
      {
        title: "Sign in — or just try it",
        body: "Students sign up with a one-time email code or Google, or jump in as a guest for one free call. JWT sessions keep them signed in; accounts live in PostgreSQL.",
        focus: ["a", "web", "api", "pg", "a-web", "web-api", "api-pg"],
      },
      {
        title: "Get matched",
        body: "Both browsers hold an open Socket.IO connection to the Node server, which pairs them up. Rate limits in Redis keep abuse out without slowing anyone down.",
        focus: ["a", "b", "api", "redis", "a-api", "b-api", "api-redis"],
      },
      {
        title: "Signal",
        body: "The two browsers swap WebRTC offers, answers and ICE candidates through that same socket. Perfect Negotiation decides who yields if both send an offer at the same moment.",
        focus: ["a", "b", "api", "a-api", "b-api"],
      },
      {
        title: "Talk",
        body: "Audio flows straight between the two browsers — peer-to-peer and encrypted by WebRTC's DTLS-SRTP. The server is out of the audio path, so latency stays low.",
        focus: ["a", "b", "a-b"],
      },
      {
        title: "Stay in touch",
        body: "Community channels keep the conversation going after the call, and the Web Push API can reach people even when the tab is closed.",
        focus: ["a", "b", "api", "pg", "a-api", "b-api", "api-pg"],
      },
    ],
    decisions: [
      {
        title: "One socket for matching and signaling",
        body: "Socket.IO carries matchmaking events and every WebRTC offer, answer and ICE candidate over a single connection per user — which is how signaling stays under 100 ms.",
      },
      {
        title: "Perfect Negotiation, not ad-hoc offer logic",
        body: "Each peer gets a polite or impolite role. When both sides send an offer at once, the polite peer rolls back and accepts the other — so an offer collision can't leave a call stuck.",
      },
      {
        title: "Redis in front of the database",
        body: "Sessions and rate limits live in Upstash Redis, so the Node server stays stateless and abusive traffic is throttled early.",
      },
      {
        title: "Hardened for production",
        body: "Helmet sets secure HTTP headers, PM2 restarts the server if it ever crashes, and JWT plus Google OAuth2 handle authentication — together that has held 99.9% uptime.",
      },
    ],
    code_sample: {
      lead: "Every call runs on WebRTC's Perfect Negotiation pattern. Each side knows whether it is the polite peer, so when both send an offer at the same moment, there is always a clear winner.",
      caption: "The Perfect Negotiation pattern at the heart of every call (simplified)",
      file: "signaling.ts",
      source: `// Each peer gets a role: one polite, one impolite.
let makingOffer = false;
let ignoreOffer = false;

pc.onnegotiationneeded = async () => {
  makingOffer = true;
  await pc.setLocalDescription();
  socket.emit("signal", { description: pc.localDescription });
  makingOffer = false;
};

socket.on("signal", async ({ description, candidate }) => {
  if (description) {
    const collision =
      description.type === "offer" &&
      (makingOffer || pc.signalingState !== "stable");
    ignoreOffer = !polite && collision;
    if (ignoreOffer) return; // impolite peer keeps its own offer

    await pc.setRemoteDescription(description); // polite peer rolls back
    if (description.type === "offer") {
      await pc.setLocalDescription();
      socket.emit("signal", { description: pc.localDescription });
    }
  } else if (candidate) {
    try {
      await pc.addIceCandidate(candidate);
    } catch (err) {
      if (!ignoreOffer) throw err;
    }
  }
});`,
    },
    infra: [
      { name: "Vercel", role: "Next.js 16 frontend" },
      { name: "Render", role: "Express + Socket.IO server, supervised by PM2" },
      { name: "Neon", role: "Serverless PostgreSQL" },
      { name: "Upstash", role: "Serverless Redis — sessions and rate limits" },
    ],
    visual: {
      kind: "call",
      title: "Two browsers, one direct line",
      caption: "Illustration — once matched, audio flows peer-to-peer and the server steps out of the way.",
    },
  },
  {
    slug: "flexitout",
    name: "FlexItOut",
    tagline: "An AI fitness coach that runs in your browser",
    year: "2025",
    timeline: "Feb — Mar 2025",
    role: "Full-stack developer",
    context: "Bajaj Finserv Health Hackathon",
    live: "https://flex-it-out-drab.vercel.app/",
    code: "https://github.com/Hardik364/Bajaj_Hackathon",
    shot: { name: "flexitout", themed: false },
    stack: ["React", "TensorFlow.js", "MoveNet", "Firebase Auth", "Node.js", "Express", "MongoDB"],
    summary:
      "FlexItOut turns a laptop webcam into a personal trainer. It watches your push-ups, squats, lunges and planks, counts every rep and tells you how to fix your form while you move — all inside the browser. I built it at the Bajaj Finserv Health Hackathon.",
    challenge:
      "Working out alone, nobody tells you your back is bending or your squat is too shallow. A coach that watches you has to react within a frame — and streaming a live camera feed to a server would be slow, expensive, and not something anyone wants from their living room.",
    goals: [
      "Feedback in the same frame — no server round-trip",
      "Privacy by design: the camera feed never leaves the browser",
      "Count a rep only when the form is good",
      "Make it a habit with challenges, workout history and a leaderboard",
    ],
    stats: [
      { value: 17, label: "body keypoints tracked every frame" },
      { value: 4, label: "exercises with their own form rules" },
      { value: 0, label: "video frames sent to a server" },
    ],
    diagramTitle: "From webcam to coaching",
    steps: [
      {
        title: "See",
        body: "Each webcam frame is drawn onto a canvas, ready for the model — the stream never leaves the page.",
        focus: ["cam", "cam-model"],
      },
      {
        title: "Detect",
        body: "TensorFlow.js runs Google's MoveNet Thunder model, which returns 17 body keypoints with a confidence score each. Points under 0.2 confidence are ignored, and at least 70% of an exercise's keypoints must be visible.",
        focus: ["cam", "model", "cam-model", "model-angles"],
      },
      {
        title: "Measure",
        body: "Joint angles come from three keypoints and a little trigonometry — elbows for push-ups and planks, knees for squats and lunges.",
        focus: ["model", "angles", "model-angles", "angles-state"],
      },
      {
        title: "Decide",
        body: "A small state machine reads the angle: a squat is 'down' below 80° and 'up' above 110°. Down then up is one rep — but only with form accuracy above 40%, and a 250 ms guard stops jittery keypoints from double-counting.",
        focus: ["angles", "state", "angles-state", "state-coach"],
      },
      {
        title: "Coach",
        body: "The canvas draws your skeleton, form guides and live angles, with cues like “Good depth, now stand up” or “Try to keep your back straight”.",
        focus: ["state", "coach", "state-coach"],
      },
      {
        title: "Save",
        body: "When a set ends, the result goes to an Express API that verifies the Firebase ID token and stores it in MongoDB — feeding workout history, challenges and the leaderboard.",
        focus: ["coach", "api", "db", "coach-api", "api-db"],
      },
    ],
    decisions: [
      {
        title: "Inference in the browser, not on a server",
        body: "TensorFlow.js runs MoveNet on the user's own device, so feedback arrives in the same frame and no video ever leaves the browser.",
      },
      {
        title: "MoveNet Thunder over Lightning",
        body: "Thunder is the more accurate of MoveNet's two single-pose models — the right trade when the job is judging form, not just finding a body.",
      },
      {
        title: "Only good reps count",
        body: "A rep needs a full down-then-up movement with form accuracy above 40%, and a 250 ms guard keeps jittery keypoints from double-counting.",
      },
      {
        title: "Firebase Auth in front of Express and MongoDB",
        body: "Firebase handles sign-up and login; the Express API verifies each Firebase ID token before it touches MongoDB, where profiles, history, challenges and leaderboard data live.",
      },
    ],
    code_sample: {
      lead: "The whole coach comes down to a little geometry and a strict rule: measure the joint, track the phase, and only count reps that were done properly.",
      caption: "How FlexItOut measures a joint and counts a rep (simplified from the source)",
      file: "ExerciseDetection.js",
      source: `// Joint angle from three keypoints, skipping low-confidence points
const calculateAngle = (a, b, c, minScore = 0.2) => {
  if ([a, b, c].some((p) => !p?.score || p.score < minScore)) return null;

  const radians =
    Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  const angle = Math.abs((radians * 180) / Math.PI);
  return angle > 180 ? 360 - angle : angle;
};

// Squat: below 80° is "down", above 110° is "up"
const state = knee < 80 ? "down" : knee > 110 ? "up" : lastState;

// A rep counts on the way back up — and only with good form
if (state === "up" && lastState === "down" && accuracy > 40) {
  setReps((n) => n + 1);
}`,
    },
    infra: [
      { name: "Browser", role: "React app + TensorFlow.js running MoveNet" },
      { name: "Firebase", role: "Authentication — sign-up and login" },
      { name: "Express API", role: "Verifies Firebase tokens; workouts, challenges, leaderboard" },
      { name: "MongoDB", role: "Profiles, workout history and challenge data" },
    ],
    visual: {
      kind: "squat",
      title: "How it sees you",
      caption: "Illustration using FlexItOut's real squat rules: down below 80°, up above 110°, one rep per full movement.",
    },
  },
];

export const getCaseStudy = (slug: string) => caseStudies.find((c) => c.slug === slug);

export const nextCaseStudy = (slug: string) => {
  const i = caseStudies.findIndex((c) => c.slug === slug);
  return caseStudies[(i + 1) % caseStudies.length];
};
