import { ImageResponse } from "next/og";

export const alt = "Hardik Bajaj — Full-stack engineer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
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
          <span>FULL-STACK ENGINEER</span>
          <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ width: 14, height: 14, borderRadius: 14, background: "#22c55e" }} />
            AVAILABLE FOR WORK
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 170, fontWeight: 700, letterSpacing: -8, lineHeight: 0.9 }}>Hardik</div>
          <div style={{ display: "flex", alignItems: "flex-end", fontSize: 170, fontStyle: "italic", fontFamily: "Georgia, serif", lineHeight: 0.95, paddingLeft: 120 }}>
            Bajaj
            <span style={{ width: 28, height: 28, borderRadius: 28, background: "#ff6a35", marginLeft: 10, marginBottom: 28 }} />
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#c9c6bf" }}>
          Real-time systems · AI voice agents · Next.js · Node.js · WebRTC · Playwright
        </div>
      </div>
    ),
    size,
  );
}
