import { ImageResponse } from "next/og";
import { caseStudies, getCaseStudy } from "@/lib/case-studies";

export const alt = "Case study by Hardik Bajaj";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return caseStudies.map((c) => ({ slug: c.slug }));
}

export default async function OG({ params }: { params: Promise<{ slug: string }> }) {
  const cs = getCaseStudy((await params).slug) ?? caseStudies[0];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0a0a0b",
          color: "#f0eee8",
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, color: "#908e87", letterSpacing: 4 }}>
          <span>CASE STUDY · {cs.year}</span>
          <span>HARDIK BAJAJ</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "flex-end", fontSize: 150, fontWeight: 700, letterSpacing: -7, lineHeight: 0.95 }}>
            {cs.name}
            <span style={{ width: 26, height: 26, borderRadius: 26, background: "#ff6a35", marginLeft: 10, marginBottom: 26 }} />
          </div>
          <div style={{ display: "flex", marginTop: 18, fontSize: 52, fontStyle: "italic", fontFamily: "Georgia, serif", color: "#c9c6bf" }}>
            {cs.tagline}
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {cs.stack.slice(0, 6).map((s) => (
            <span
              key={s}
              style={{ display: "flex", fontSize: 24, color: "#f0eee8", border: "1px solid #3a3936", borderRadius: 999, padding: "8px 20px" }}
            >
              {s}
            </span>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
