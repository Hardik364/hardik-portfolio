/*
 * What the voice guide's AI knows about Hardik (app/api/guide/route.ts): the site's own content
 * as plain text, built from lib/data.ts and lib/case-studies.ts, so it stays in step with them.
 */
import { caseStudies } from "./case-studies";
import { education, experience, featured, moreWork, profile, services, skills, stats } from "./data";

export function guideFacts() {
  const out: string[] = [
    `# ${profile.name}`,
    `${profile.role} based in ${profile.location}. Available for freelance projects and full-time roles.`,
    `In his own words: ${profile.intro}`,
    `Contact: the contact form at the bottom of this page (it emails him), email ${profile.email}, LinkedIn ${profile.linkedin}, GitHub ${profile.github}. His resume is a PDF linked from the site's navigation.`,
    "",
    "## Numbers",
    ...stats.map((s) => `- ${s.prefix ?? ""}${s.value}${s.suffix ?? ""} ${s.label}`),
    "",
    "## Experience (most recent first)",
  ];
  for (const r of experience) {
    out.push(`### ${r.title} at ${r.company} (${r.period}, ${r.place})`, r.blurb, ...r.points.map((p) => `- ${p}`), `Tags: ${r.tags.join(", ")}`);
  }
  out.push("", "## Featured projects");
  for (const p of featured) {
    out.push(
      `### ${p.name} (${p.period}): ${p.tagline}`,
      p.description,
      `Stack: ${p.stack.join(", ")}`,
      `Numbers: ${p.metrics.map((m) => `${m.k} ${m.v}`).join("; ")}`,
      `Highlights: ${p.highlights.join("; ")}`,
    );
  }
  out.push("", "## Case studies (written by Hardik in the first person)");
  for (const c of caseStudies) {
    out.push(
      `### ${c.name}: ${c.timeline}. Role: ${c.role}. ${c.context}.`,
      c.summary,
      `Challenge: ${c.challenge}`,
      `Goals: ${c.goals.join("; ")}`,
      ...c.steps.map((s) => `- ${s.title}: ${s.body}`),
      ...c.decisions.map((d) => `- Decision: ${d.title}. ${d.body}`),
      `Infrastructure: ${c.infra.map((i) => `${i.name} (${i.role})`).join("; ")}`,
    );
  }
  out.push(
    "",
    "## More work",
    ...moreWork.map((w) => `- ${w.name} (${w.kind}): ${w.description} Stack: ${w.stack.join(", ")}.`),
    "",
    "## Services",
    ...services.map((s) => `- ${s.title}: ${s.body}`),
    "",
    "## Skills",
    ...skills.map((s) => `- ${s.group}: ${s.items.join(", ")}${s.note ? `. ${s.note}` : ""}`),
    "",
    "## Education",
    ...education.map((e) => `- ${e.degree}, ${e.school} (${e.period}, ${e.place})`),
  );
  return out.join("\n");
}
