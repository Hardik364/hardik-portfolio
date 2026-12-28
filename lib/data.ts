export const profile = {
  name: "Hardik Bajaj",
  first: "Hardik",
  last: "Bajaj",
  role: "Full-stack engineer",
  location: "Punjab, India",
  timezone: "Asia/Kolkata",
  email: "Hardikbajaj364@gmail.com",
  github: "https://github.com/Hardik364",
  githubHandle: "Hardik364",
  linkedin: "https://www.linkedin.com/in/hardikbajaj364",
  linkedinHandle: "hardikbajaj364",
  resume: "/Hardik_Bajaj_Resume.pdf",
  /** Paste a free Cal.com link (e.g. "https://cal.com/your-name/15min") to show a "Book a call" button. */
  booking: "",
  rotating: [
    "real-time systems",
    "AI voice agents",
    "full-stack products",
    "test automation",
  ],
  intro:
    "I build production web apps end to end — real-time voice and chat, REST APIs, auth and cloud deploys — and I test them like someone is trying to break them. That mix of builder and breaker is why what I ship holds up.",
};

export const stats = [
  { value: 1200, suffix: "+", label: "concurrent users on OpenChat" },
  { value: 100, prefix: "<", suffix: "ms", label: "WebSocket latency in production" },
  { value: 99.9, suffix: "%", decimals: 1, label: "uptime across a four-service deploy" },
  { value: 2, label: "startup roles shipping to real customers" },
];

export type Role = {
  company: string;
  url: string;
  domain: string;
  title: string;
  period: string;
  place: string;
  blurb: string;
  points: string[];
  tags: string[];
};

export const experience: Role[] = [
  {
    company: "Marklinea",
    url: "https://www.marklinea.com",
    domain: "marklinea.com",
    title: "Founder's Intern",
    period: "Feb 2026 — Aug 2026",
    place: "Remote",
    blurb: "AI agents that research, call and qualify inbound sales leads.",
    points: [
      "Built an internal call simulator for Chloe, the company's AI voice sales agent — running conversations across personas and edge cases to surface failure modes before release.",
      "Owned real-time voice signaling with WebRTC and LiveKit: connection negotiation, session stability and low-latency audio streaming.",
      "Shipped a contact-scraping API and LinkedIn enrichment pipeline that automated lead collection.",
      "Benchmarked TTS/STT providers on latency, cost and quality, and drove the vendor choice that cut per-call audio cost.",
    ],
    tags: ["WebRTC", "LiveKit", "Voice AI", "TTS / STT", "Node.js"],
  },
  {
    company: "Sprouts.ai",
    url: "https://sprouts.ai",
    domain: "sprouts.ai",
    title: "Software Development Intern — SDET",
    period: "Jul 2025 — Feb 2026",
    place: "Mohali, India",
    blurb: "AI-driven ABM and go-to-market intelligence platform.",
    points: [
      "Validated AI message generation and CRM/CMP data sync for the Hyper-Personalized Messaging module inside a MERN product team.",
      "Tested and debugged REST endpoints in Postman — payloads, auth flows, status codes and data consistency across environments.",
      "Traced message delivery through Kafka logs to isolate queue-level inconsistencies, then worked with developers in JIRA to reproduce, prioritise and close them.",
    ],
    tags: ["QA / SDET", "Postman", "Kafka", "MERN", "Agile"],
  },
];

export type Project = {
  /** Matches a case study in lib/case-studies.ts — the card links to /work/<slug>. */
  slug: string;
  name: string;
  tagline: string;
  description: string;
  period: string;
  stack: string[];
  live?: string;
  code?: string;
  image: string;
  metrics: { k: string; v: string }[];
  highlights: string[];
};

export const featured: Project[] = [
  {
    slug: "openchat",
    name: "OpenChat",
    tagline: "Peer-to-peer voice for college students",
    description:
      "A real-time platform where students match into encrypted voice calls, message each other and talk in community forums. Socket.IO handles matching and signaling, WebRTC Perfect Negotiation keeps calls connected, and Redis manages sessions and rate limits.",
    period: "2026",
    stack: ["Next.js 16", "Node.js", "Express", "PostgreSQL", "Redis", "Socket.IO", "WebRTC"],
    live: "https://openchat-stell.vercel.app/signup",
    code: "https://github.com/Hardik364/Vybe",
    image: "openchat",
    metrics: [
      { k: "1,200+", v: "concurrent users" },
      { k: "<100ms", v: "socket latency" },
      { k: "99.9%", v: "uptime" },
    ],
    highlights: ["JWT + Google OAuth2", "Web Push notifications", "Neon · Upstash · Render · Vercel"],
  },
  {
    slug: "flexitout",
    name: "FlexItOut",
    tagline: "An AI fitness coach that runs in your browser",
    description:
      "Built at the Bajaj Finserv Health Hackathon. TensorFlow.js tracks your pose from the webcam, counts reps and corrects your form live — all on the device, so no video ever leaves the browser. Firebase handles sign-in; workout history, challenges and a leaderboard live on an Express and MongoDB API.",
    period: "2025",
    stack: ["React", "TensorFlow.js", "Firebase", "Node.js", "Express", "MongoDB"],
    live: "https://flex-it-out-drab.vercel.app/",
    code: "https://github.com/Hardik364/Bajaj_Hackathon",
    image: "flexitout",
    metrics: [
      { k: "17", v: "keypoints per frame" },
      { k: "4", v: "exercises coached" },
      { k: "0", v: "frames uploaded" },
    ],
    highlights: ["MoveNet on TensorFlow.js", "Rep counting + live form cues", "Challenges + leaderboard"],
  },
];

export type Work = {
  name: string;
  kind: string;
  description: string;
  stack: string[];
  code: string;
  glyph: "kron" | "linkedin" | "leave" | "queue";
};

export const moreWork: Work[] = [
  {
    name: "KRON",
    kind: "Security platform · Rust",
    description:
      "A SIEM built as a Rust workspace — collector, normalizer, stream processor, alerting, SOAR and compliance crates on Tokio, Axum and gRPC — plus a Flutter app for analysts on call.",
    stack: ["Rust", "Tokio", "Axum", "gRPC", "Flutter"],
    code: "https://github.com/Hardik364/Kron",
    glyph: "kron",
  },
  {
    name: "LinkedIn Post Studio",
    kind: "Chrome extension",
    description:
      "A Manifest V3 side panel that drafts five LinkedIn posts from a topic and tone, edits them inline, schedules them and fills the composer for you. Fully local — no keys, no servers.",
    stack: ["JavaScript", "Manifest V3", "Chrome APIs"],
    code: "https://github.com/Hardik364/linkedin-post-studio",
    glyph: "linkedin",
  },
  {
    name: "Leave Management",
    kind: "Full-stack app",
    description:
      "Role-based leave requests and approvals with JWT access + refresh tokens, Sequelize, Swagger docs, rate limiting and a CI pipeline on GitHub Actions.",
    stack: ["React", "Express", "Sequelize", "JWT", "CI"],
    code: "https://github.com/Hardik364/Employee-Leave-Management-System",
    glyph: "leave",
  },
  {
    name: "Data Ingestion API",
    kind: "Backend system",
    description:
      "An Express service that batches ingestion jobs, processes them asynchronously through a priority queue and rate-limits throughput, with status tracking and tests.",
    stack: ["Node.js", "Express", "Queues", "Testing"],
    code: "https://github.com/Hardik364/data-ingestion-api",
    glyph: "queue",
  },
];

/**
 * The "Live from GitHub" panel under More work. It refreshes from the GitHub API every hour.
 * Repositories named in `hidden` never appear in it (forks, archived repos and the profile README
 * are left out automatically). Set `show: false` to remove the panel.
 */
export const githubActivity = {
  show: true,
  hidden: ["OPJewellers", "learning-dashboard", "hardik-portfolio", "Testing"],
};

/** Options in the contact form — the API route accepts exactly these. */
export const CONTACT_TYPES = ["Full-time role", "Freelance project", "Collaboration", "Something else"] as const;
export const CONTACT_BUDGETS = ["Under $1k", "$1k–$5k", "$5k–$10k", "$10k+", "Not sure yet"] as const;

export const services = [
  {
    title: "Full-stack web apps",
    body: "From idea to deployed product — Next.js and React on the front, Node and PostgreSQL behind it, auth and payments wired in.",
  },
  {
    title: "Real-time features",
    body: "Live chat, voice and video calling, presence and notifications with WebRTC, Socket.IO and LiveKit that stay fast under load.",
  },
  {
    title: "AI integrations",
    body: "Voice agents, LLM features with OpenAI, Gemini and LangChain, RAG over your data, and in-browser ML with TensorFlow.js. The voice guide on this page is one of mine.",
  },
  {
    title: "Testing & QA automation",
    body: "Playwright end-to-end suites, API testing and regression checks that catch problems before your users do.",
  },
];

export type SkillGroup = {
  group: string;
  items: string[];
  /** A short line under the items. */
  note?: string;
};

export const skills: SkillGroup[] = [
  { group: "Languages", items: ["JavaScript", "TypeScript", "Java", "SQL", "HTML5", "CSS3"] },
  { group: "Frontend", items: ["Next.js", "React", "Tailwind CSS", "Framer Motion"] },
  { group: "Backend", items: ["Node.js", "Express", "REST APIs", "Socket.IO", "WebRTC", "LiveKit"] },
  { group: "Data", items: ["PostgreSQL", "MongoDB", "Redis", "Kafka"] },
  { group: "AI / ML", items: ["LangChain", "RAG", "OpenAI APIs", "Gemini API", "TensorFlow.js"] },
  {
    group: "AI tools",
    items: ["Claude Code", "GitHub Copilot", "Microsoft Copilot"],
    note: "For faster code, tests, docs and presentations.",
  },
  { group: "Cloud & DevOps", items: ["AWS", "Docker", "GitHub Actions", "Vercel", "Render"] },
  { group: "Testing", items: ["Playwright", "Postman", "API testing", "Regression", "JIRA"] },
];

export const marquee = [
  "Next.js", "React", "TypeScript", "Node.js", "WebRTC", "LiveKit", "Socket.IO", "PostgreSQL",
  "Redis", "Playwright", "TensorFlow.js", "LangChain", "Gemini API", "AWS", "Docker", "Rust",
];

export const education = [
  {
    school: "Chitkara University",
    degree: "B.E. Computer Science Engineering",
    period: "2022 — 2026",
    place: "Punjab, India",
  },
  {
    school: "Deakin University",
    degree: "Semester exchange — Computer Science",
    period: "Exchange",
    place: "Burwood, Melbourne",
  },
];
