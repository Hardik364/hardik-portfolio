/*
 * The voice guide's script (components/voice-guide.tsx): what it says about each part of the
 * portfolio, and how it reads a typed or spoken question. It speaks as Hardik, in the first person,
 * and its greeting says it's a voice version of him. Every fact comes from lib/data.ts. The
 * hand-written phrasing below (ROLE_NOTES, the about line) paraphrases it, so edit them together.
 */
import { education, experience, featured, marquee, moreWork, profile, services, skills, type Project, type Role, type Work } from "./data";

export type Section = "#about" | "#work" | "#experience" | "#services" | "#skills" | "#contact";
export type GuideLink = { label: string; href: string; external?: boolean };

export type Reply = {
  /** Shown in the chat. */
  text: string;
  /** Said instead of `text` when the two should differ. Either way it goes through `forSpeech`. */
  speech?: string;
  /** Brought into view while the reply is spoken. */
  section?: Section;
  links?: GuideLink[];
  /** For an AI answer: the server's signature for each spoken sentence, so the natural voice will read it. */
  sigs?: string[];
};

export type Intent = { kind: "reply"; reply: Reply } | { kind: "tour" } | { kind: "stop" };

/* ───────────────────────── helpers ───────────────────────── */

const list = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/** Lower-cases a leading capital, but leaves acronyms ("AI agents") alone. */
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

const MONTHS: Record<string, string> = {
  Jan: "January", Feb: "February", Mar: "March", Apr: "April", May: "May", Jun: "June",
  Jul: "July", Aug: "August", Sep: "September", Oct: "October", Nov: "November", Dec: "December",
};

/** "Feb 2026 — Aug 2026" → "from February to August 2026". */
export function spokenPeriod(period: string) {
  const m = period.match(/^(\w{3}) (\d{4})\s*[—–-]\s*(?:(\w{3}) (\d{4})|(present|now))$/i);
  if (!m) return period;
  const [, m1, y1, m2, y2, now] = m;
  const from = MONTHS[m1] ?? m1;
  if (now) return `since ${from} ${y1}`;
  const to = MONTHS[m2] ?? m2;
  return y1 === y2 ? `from ${from} to ${to} ${y2}` : `from ${from} ${y1} to ${to} ${y2}`;
}

/** "Hardikbajaj364@gmail.com" → "hardik bajaj 3 6 4, at gmail dot com". */
function spokenEmail(email: string) {
  const [local, domain] = email.toLowerCase().split("@");
  const name = [profile.first, profile.last]
    .reduce((s, part) => s.replace(part.toLowerCase(), ` ${part.toLowerCase()} `), local)
    .replace(/\d/g, (d) => ` ${d} `);
  return `${name.replace(/\s+/g, " ").trim()}, at ${domain.replace(/\./g, " dot ")}`;
}

/** Spelling hints for speech synthesis: product names, acronyms and symbols it would misread. */
const SAY: [RegExp, string][] = [
  [new RegExp(profile.email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), spokenEmail(profile.email)],
  [/\bNext\.js\b/gi, "Next JS"],
  [/\bNode\.js\b/gi, "Node JS"],
  [/\bTensorFlow\.js\b/gi, "TensorFlow JS"],
  [/\bSocket\.IO\b/gi, "Socket I O"],
  [/\bSprouts\.ai\b/gi, "Sprouts A I"],
  [/\bKRON\b/g, "Kron"],
  [/\bSDET\b/g, "S D E T"],
  [/\bPDF\b/g, "P D F"],
  [/\bAWS\b/g, "A W S"],
  [/\bJWT\b/g, "J W T"],
  [/\bgRPC\b/g, "g R P C"],
  [/\bRAG\b/g, "rag"],
  [/(\d),(\d{3})\+/g, "over $1$2"],
  [/(\d+)\+/g, "over $1"],
  [/<\s?(\d+)\s?ms\b/g, "under $1 milliseconds"],
  [/\s*[—–]\s*/g, ", "],
  [/\s*·\s*/g, ", "],
  [/\s*&\s*/g, " and "],
  [/\s{2,}/g, " "],
];

export const forSpeech = (text: string) => SAY.reduce((s, [re, to]) => s.replace(re, to), text).trim();

/** What the voice says for a reply. */
export const spoken = (reply: Reply) => forSpeech(reply.speech ?? reply.text);

/**
 * Spoken text in sentence-sized pieces, none much longer than 200 characters: the browser voice
 * speaks one piece at a time (Chrome cuts off long ones), and the natural voice fetches one
 * recording per piece.
 */
export function sentences(text: string) {
  const out: string[] = [];
  for (let s of text.replace(/([.!?])\s+/g, "$1\u0000").split("\u0000")) {
    s = s.trim();
    while (s.length > 200) {
      let cut = s.lastIndexOf(", ", 200);
      if (cut < 60) cut = s.lastIndexOf(" ", 200);
      if (cut < 1) break;
      out.push(s.slice(0, cut + 1).trim());
      s = s.slice(cut + 1).trim();
    }
    if (s) out.push(s);
  }
  return out;
}

/** A reply with a lead-in before it, the way the tour says it. */
export const withLead = (reply: Reply, lead?: string): Reply =>
  lead ? { ...reply, text: `${lead} ${reply.text}`, speech: reply.speech && `${lead} ${reply.speech}` } : reply;

/* ───────────────────────── replies ───────────────────────── */

/** The first hello. It says straight away that this is a voice (or AI) version of Hardik, not him live. */
export const greeting = (ai: boolean): Reply => ({
  text: `Hi, I'm ${profile.first}! Well, ${ai ? "an AI" : "a voice"} version of me that lives on this site. I can give you a quick tour of my work, or tell you about my experience, projects and skills, or how to reach me. Where would you like to start?`,
});

export const welcomeBack: Reply = { text: "Welcome back! What would you like to know?" };

const help: Reply = {
  text: "That's not something I can answer here. I can tell you about my experience, my projects or my skills, or how to reach me. Pick a topic below.",
};

const hello: Reply = { text: "Hi there! Ask me about my work, or pick a topic below." };
const thanks: Reply = { text: "You're welcome! Anything else you'd like to know?" };

const whoAmI: Reply = {
  text: `I'm a voice version of ${profile.first}, built into this portfolio. Everything I say comes from my resume, and I can walk you through it section by section. To reach the real me, use the contact form.`,
};

/** How the guide sums up each role, keyed by company ("where I …"). A role without a note is read from its data. */
const ROLE_NOTES: Record<string, { as: string; did: string }> = {
  Marklinea: {
    as: "Founder's Intern",
    did: "built a call simulator for Chloe, the company's AI voice sales agent, and owned the real-time voice signaling with WebRTC and LiveKit",
  },
  "Sprouts.ai": {
    as: "an SDET intern",
    did: "tested AI message generation, REST APIs and Kafka message delivery for an AI go-to-market platform",
  },
};

const ongoing = (r: Role) => /present|now/i.test(r.period);

function roleLine(r: Role, i: number) {
  const note = ROLE_NOTES[r.company] ?? { as: r.title, did: `worked on ${lowerFirst(r.blurb.replace(/\.$/, ""))}` };
  const lead = i === 0 ? (ongoing(r) ? "Right now" : "Most recently") : "Before that";
  const was = ongoing(r) ? "I'm" : "I was";
  return {
    text: `${lead}, ${was} ${note.as} at ${r.company} (${r.period}), where I ${note.did}.`,
    speech: `${lead}, ${was} ${note.as} at ${r.company}, ${spokenPeriod(r.period)}, where I ${note.did}.`,
  };
}

function experienceReply(): Reply {
  const lines = experience.map(roleLine);
  return {
    text: lines.map((l) => l.text).join(" "),
    speech: lines.map((l) => l.speech).join(" "),
    section: "#experience",
  };
}

function roleReply(r: Role): Reply {
  const as = ROLE_NOTES[r.company]?.as ?? r.title;
  const did = r.points.slice(0, 3).map((p) => `I ${lowerFirst(p)}`).join(" ");
  const was = ongoing(r) ? "I'm" : "I was";
  return {
    text: `At ${r.company} (${r.period}) ${was} ${as}. ${did}`,
    speech: `At ${r.company}, ${spokenPeriod(r.period)}, ${was} ${as}. ${did}`,
    section: "#experience",
    links: [{ label: r.domain, href: r.url, external: true }],
  };
}

function workReply(): Reply {
  const [a, b] = featured;
  return {
    text: `My two featured projects are ${a.name}, ${lowerFirst(a.tagline)}, and ${b.name}, ${lowerFirst(b.tagline)}. Beyond those, there's ${list(moreWork.map((w) => w.name))}. Ask me about any of them.`,
    section: "#work",
  };
}

function projectReply(p: Project): Reply {
  const links: GuideLink[] = [{ label: "Case study", href: `/work/${p.slug}` }];
  if (p.live) links.push({ label: "Live site", href: p.live, external: true });
  if (p.code) links.push({ label: "Code", href: p.code, external: true });
  return {
    text: `${p.name}: ${lowerFirst(p.tagline)}. ${p.description} In numbers: ${list(p.metrics.map((m) => `${m.k} ${m.v}`))}.`,
    section: "#work",
    links,
  };
}

function otherWorkReply(w: Work): Reply {
  return {
    text: `${w.name} (${w.kind}). ${w.description}`,
    section: "#work",
    links: [{ label: "Code", href: w.code, external: true }],
  };
}

const group = (name: string) => skills.find((s) => s.group === name)?.items ?? [];

function skillsReply(): Reply {
  return {
    text: `I code in ${list(group("Languages").slice(0, 4))}. On the front end I work with ${list(group("Frontend"))}; on the back end, ${list(group("Backend"))}, with ${list(group("Data"))} for data. For AI I use ${list(group("AI / ML"))}, and I test with ${list(group("Testing").slice(0, 2))}.`,
    section: "#skills",
  };
}

function aboutReply(): Reply {
  const [uni, exchange] = education;
  return {
    text: `I'm ${profile.name}, a ${profile.role.toLowerCase()} from ${profile.location}. I build production web apps end to end, from real-time voice and chat to APIs, auth and cloud deploys, and I test them like someone is trying to break them. I studied at ${uni.school}${exchange ? `, with a semester exchange at ${exchange.school}` : ""}.`,
    section: "#about",
  };
}

function servicesReply(): Reply {
  return {
    text: `I'm open to freelance projects and full-time roles, and I can help with ${list(services.map((s) => lowerFirst(s.title)))}. The contact form is the quickest way to start.`,
    section: "#services",
  };
}

function contactReply(): Reply {
  const text = (email: string) =>
    `The quickest way is the contact form at the bottom of this page. It comes straight to my inbox. You can also email me at ${email}, or find me on LinkedIn and GitHub.`;
  return {
    text: text(profile.email),
    speech: text(spokenEmail(profile.email)),
    section: "#contact",
    links: [
      { label: "Email", href: `mailto:${profile.email}` },
      { label: "LinkedIn", href: profile.linkedin, external: true },
      { label: "GitHub", href: profile.github, external: true },
    ],
  };
}

function resumeReply(): Reply {
  return {
    text: "Here's my resume. It opens as a PDF in a new tab.",
    links: [{ label: "Open resume", href: profile.resume, external: true }],
  };
}

/* ───────────────────────── tour ───────────────────────── */

/** The full tour follows the page from top to bottom, so it only ever scrolls down. */
export function tourSteps(): { lead: string; reply: Reply }[] {
  return [
    { lead: "Let's start with who I am.", reply: aboutReply() },
    { lead: "Here's what I've built.", reply: workReply() },
    { lead: "Now, my experience.", reply: experienceReply() },
    { lead: "Here's my toolkit.", reply: skillsReply() },
    { lead: "And finally, how to reach me.", reply: contactReply() },
  ];
}

export const tourEnd: Reply = {
  text: "That's the tour! Ask me about anything you saw, or pick a topic below.",
};

/* ───────────────────────── understanding a question ───────────────────────── */

type Tech = { name: string; keys: Set<string> };

/** Extra ways people name a technology. */
const TECH_ALIASES: Record<string, string[]> = {
  "Node.js": ["node"],
  "Next.js": ["nextjs"],
  JavaScript: ["js"],
  TypeScript: ["ts"],
  PostgreSQL: ["postgres"],
  MongoDB: ["mongo"],
  "Tailwind CSS": ["tailwind"],
  "Framer Motion": ["framer"],
  "OpenAI APIs": ["openai", "gpt", "chatgpt"],
  "TensorFlow.js": ["tensorflow", "tfjs"],
  "Socket.IO": ["socket", "websocket", "websockets"],
  "REST APIs": ["restapi", "restapis"],
  HTML5: ["html"],
  CSS3: ["css"],
};

/** Too generic to answer "yes, I know it" about. */
const NOT_TECH = new Set(["testing", "queues", "agile", "regression", "apitesting", "ci", "voiceai", "ttsstt", "qasdet"]);

const techs: Tech[] = (() => {
  const names = [
    ...skills.flatMap((s) => s.items),
    ...marquee,
    ...featured.flatMap((p) => p.stack),
    ...moreWork.flatMap((w) => w.stack),
    ...experience.flatMap((r) => r.tags),
  ].map((n) => n.replace(/\s+\d+$/, "")); // "Next.js 16" → "Next.js"
  const byKey = new Map<string, Tech>();
  for (const name of names) {
    const key = squash(name);
    if (!key || NOT_TECH.has(key) || byKey.has(key)) continue;
    const tech = { name, keys: new Set([key, ...(TECH_ALIASES[name] ?? [])]) };
    byKey.set(key, tech);
  }
  return [...byKey.values()];
})();

/** Whether `text` names `tech` as a whole word ("Java" is not in "JavaScript"). */
function mentions(text: string, tech: Tech) {
  const escaped = tech.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(text.toLowerCase());
}

function techReply(found: Tech[]): Reply {
  const lines = found.slice(0, 2).map((t) => {
    const roles = experience.filter((r) => [...r.tags, ...r.points].some((s) => mentions(s, t))).map((r) => r.company);
    const projects = [...featured, ...moreWork].filter((p) => p.stack.some((s) => mentions(s, t))).map((p) => p.name);
    const where = [roles.length ? `at ${list(roles)}` : "", projects.length ? `in ${list(projects)}` : ""].filter(Boolean);
    if (where.length) return `Yes, ${t.name} is part of my toolkit. I've used it ${where.join(" and ")}.`;
    const home = skills.find((s) => s.items.some((i) => squash(i) === squash(t.name)));
    return `Yes, ${t.name} is part of my toolkit${home ? `, under ${home.group}` : ""}.`;
  });
  return { text: lines.join(" "), section: "#skills" };
}

/** Word groups of one to three words, squashed: "next js" → "nextjs", "flex it out" → "flexitout". */
function grams(q: string) {
  const words = q.split(/\s+/).map((w) => squash(w.replace(/'s$/, ""))).filter(Boolean);
  const out: string[] = [];
  for (let n = 1; n <= 3; n++) {
    for (let i = 0; i + n <= words.length; i++) out.push(words.slice(i, i + n).join(""));
  }
  return out;
}

const PROJECT_ALIASES: Record<string, string[]> = {
  OpenChat: ["vybe"],
  FlexItOut: ["flex", "fitness"],
  KRON: ["siem"],
  "LinkedIn Post Studio": ["extension", "chromeextension", "linkedinpost"],
  "Leave Management": ["leaveapp", "leavemanagementsystem"],
  "Data Ingestion API": ["ingestion", "dataingestion"],
};

const COMPANY_ALIASES: Record<string, string[]> = {
  Marklinea: ["chloe"],
  "Sprouts.ai": ["sprouts"],
};

/** Reads a question, typed or spoken, and decides what to say. */
export function answer(input: string): Intent {
  const q = ` ${input.toLowerCase().replace(/[^a-z0-9.+#' ]+/g, " ").replace(/\s+/g, " ").trim()} `;
  const has = (re: RegExp) => re.test(q);
  const g = new Set(grams(q));
  const reply = (r: Reply): Intent => ({ kind: "reply", reply: r });

  if (has(/\b(stop|quiet|shut up|pause|silence|enough)\b/)) return { kind: "stop" };
  if (has(/\b(tour|walk me|walk through|show me around|everything|overview|guide me)\b/)) return { kind: "tour" };
  // "Who are you?" gets the about answer; these ask what's talking.
  // "AI" only at the end: "are you an AI engineer?" is about skills.
  const asksWhat = /\b(are you|is this|am i (talking|speaking) (to|with)) (really |actually )?((the |a )?real|(a )?human|a person|a (ro)?bot|a chatbot|a recording|hardik|(an? )?ai( bot| chatbot| assistant| voice| version)? $)/;
  if (has(/\bwhat are you\b|\breal hardik\b/) || has(asksWhat)) {
    return reply(whoAmI);
  }
  if (has(/\b(resume|cv|pdf|download)\b/)) return reply(resumeReply());

  const role = experience.find((r) => [squash(r.company), ...(COMPANY_ALIASES[r.company] ?? [])].some((k) => g.has(k)));
  if (role) return reply(roleReply(role));

  const project = featured.find((p) => [squash(p.name), ...(PROJECT_ALIASES[p.name] ?? []).map(squash)].some((k) => g.has(k)));
  if (project) return reply(projectReply(project));
  const other = moreWork.find((w) => [squash(w.name), ...(PROJECT_ALIASES[w.name] ?? []).map(squash)].some((k) => g.has(k)));
  if (other) return reply(otherWorkReply(other));

  // "node js" names Node.js, not also JavaScript ("js"): drop a match that a longer one contains.
  const hits = techs
    .map((t) => ({ t, key: [...t.keys].filter((k) => g.has(k)).sort((a, b) => b.length - a.length)[0] }))
    .filter((h): h is { t: Tech; key: string } => !!h.key);
  const found = hits.filter((h) => !hits.some((o) => o !== h && o.key.length > h.key.length && o.key.includes(h.key))).map((h) => h.t);
  if (found.length) return reply(techReply(found));

  if (has(/\b(contact|e ?mail|mail|reach|touch|linkedin|github|phone|number|connect|socials?)\b|\b(leave|send) ((him|you) )?a message\b|\bmessage (him|you)\b/)) {
    return reply(contactReply());
  }
  if (has(/\b(hire|hiring|freelance|freelancer|available|availability|services?|rates?|budget|pricing|cost|full time|full.time|open to)\b/)) {
    return reply(servicesReply());
  }
  if (has(/\b(experience|worked|work history|jobs?|career|intern|internships?|compan(y|ies)|employ\w*|previous|roles?)\b|\bwhere (did|does|do|has|have) (he|you) work|\bworks? (at|for)\b/)) {
    return reply(experienceReply());
  }
  if (has(/\b(projects?|built|build|made|portfolio|apps?|products?|showcase|case stud(y|ies)|work)\b/)) return reply(workReply());
  if (has(/\b(skills?|stack|tech|technolog\w*|tools?|toolkit|languages?|frameworks?|know|good at|expert\w*|strengths?)\b/)) {
    return reply(skillsReply());
  }
  if (has(/\bwhat (does|did|do) (he|you) do\b|\b(about|who|introduce|introduction|himself|yourself|background|bio|summary|education|stud(y|ied|ies)|universit\w*|college|degree|school|graduat\w*|from|hardik|bajaj)\b/)) {
    return reply(aboutReply());
  }
  if (has(/^ (hi+|hello|hey|hiya|yo|namaste|hola|good (morning|afternoon|evening))\b/)) {
    return reply(hello);
  }
  if (has(/\b(thanks|thank you|thx|cool|great|awesome|nice|perfect|ok|okay)\b/)) {
    return reply(thanks);
  }
  return reply(help);
}

/** The topic buttons under the chat. `ask` goes through `answer`, like a typed question. */
export const TOPICS = [
  { label: "Full tour", ask: "tour" },
  { label: "Experience", ask: "experience" },
  { label: "Projects", ask: "projects" },
  { label: "Skills", ask: "skills" },
  { label: "About me", ask: "about" },
  { label: "Contact", ask: "contact" },
  { label: "Resume", ask: "resume" },
] as const;

/**
 * Every sentence the script can say, as the voice reads it. The natural voice
 * (app/api/voice/route.ts) records only these and the AI answers it has signed.
 */
export function scriptLines(): string[] {
  const replies: Reply[] = [
    greeting(true),
    greeting(false),
    welcomeBack,
    help,
    hello,
    thanks,
    whoAmI,
    tourEnd,
    aboutReply(),
    workReply(),
    experienceReply(),
    skillsReply(),
    servicesReply(),
    contactReply(),
    resumeReply(),
    ...experience.map(roleReply),
    ...featured.map(projectReply),
    ...moreWork.map(otherWorkReply),
    ...techs.map((t) => techReply([t])), // a reply about two is these lines in pairs
    ...tourSteps().map((s) => withLead(s.reply, s.lead)),
  ];
  return replies.flatMap((r) => sentences(spoken(r)));
}
