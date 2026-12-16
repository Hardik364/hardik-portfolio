import { CONTACT_BUDGETS, CONTACT_TYPES, profile } from "@/lib/data";

/*
 * Contact form → email, through Resend's free tier (https://resend.com — 3,000 emails a month).
 *
 *   RESEND_API_KEY      required — without it the form tells visitors to email you directly
 *   CONTACT_TO_EMAIL    where messages go (default: the email in lib/data.ts)
 *   CONTACT_FROM_EMAIL  sender (default: "Portfolio <onboarding@resend.dev>", which Resend only
 *                       delivers to the address you signed up with — verify a domain to change it)
 */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

/** Small per-instance limiter: enough to stop someone hammering the form. */
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  const blocked = recent.length >= MAX_PER_WINDOW;
  if (!blocked) recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  }
  return blocked;
}

const reply = (body: unknown, status = 200) => Response.json(body, { status });

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

export async function POST(req: Request) {
  let data: Record<string, unknown>;
  try {
    data = await req.json();
  } catch {
    return reply({ error: "invalid-json" }, 400);
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return reply({ error: "invalid-json" }, 400);

  const field = (k: string, max: number) => (typeof data[k] === "string" ? (data[k] as string).trim().slice(0, max) : "");
  const name = field("name", 100).replace(/\s+/g, " ");
  const email = field("email", 200);
  const type = field("type", 40);
  const budget = type === "Freelance project" ? field("budget", 40) : "";
  const message = field("message", 5000);
  const company = field("company", 200); // honeypot — people never see this field
  const startedAt = Number(data.startedAt);

  // Bots fill hidden fields and submit instantly. Tell them it worked; send nothing.
  if (company || (Number.isFinite(startedAt) && Date.now() - startedAt < 3000)) return reply({ ok: true });

  const fields: Record<string, string> = {};
  if (!name) fields.name = "Please tell me your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fields.email = "That email doesn't look right.";
  if (!(CONTACT_TYPES as readonly string[]).includes(type)) fields.type = "Pick what this is about.";
  if (budget && !(CONTACT_BUDGETS as readonly string[]).includes(budget)) fields.budget = "Pick a budget range.";
  if (message.length < 10) fields.message = "A little more detail, please — at least 10 characters.";
  if (Object.keys(fields).length) return reply({ error: "invalid", fields }, 400);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  if (limited(ip)) return reply({ error: "rate-limited" }, 429);

  const key = process.env.RESEND_API_KEY;
  if (!key) return reply({ error: "not-configured" }, 503);

  const about = budget ? `${type} · budget ${budget}` : type;
  const subject = `Portfolio — ${about} — ${name}`;
  const text = `${name} <${email}>\n${about}\n\n${message}\n\n— Sent from the contact form on your portfolio. Reply to answer ${name} directly.`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#121211">
<p style="margin:0 0 4px"><strong>${esc(name)}</strong> &lt;${esc(email)}&gt;</p>
<p style="margin:0 0 20px;color:#67655e">${esc(about)}</p>
<p style="margin:0 0 24px;white-space:pre-wrap">${esc(message)}</p>
<p style="margin:0;color:#908e87;font-size:13px">Sent from the contact form on your portfolio. Reply to answer ${esc(name)} directly.</p>
</div>`;

  try {
    const res = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>",
        // Lower-case: Resend's test sender matches your account address case-sensitively.
        to: [(process.env.CONTACT_TO_EMAIL?.trim() || profile.email).toLowerCase()],
        reply_to: email,
        subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("contact: Resend answered", res.status, (await res.text().catch(() => "")).slice(0, 300));
      return reply({ error: "send-failed" }, 502);
    }
  } catch (err) {
    console.error("contact: could not reach Resend", err);
    return reply({ error: "send-failed" }, 502);
  }

  return reply({ ok: true });
}
