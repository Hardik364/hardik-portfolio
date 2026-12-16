import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#121211",
          borderRadius: 32,
          color: "#f3f1ec",
          fontSize: 34,
          fontStyle: "italic",
          fontFamily: "Georgia, serif",
        }}
      >
        hb
        <div style={{ width: 9, height: 9, borderRadius: 9, background: "#f04a16", marginLeft: 2, marginTop: 14 }} />
      </div>
    ),
    size,
  );
}
