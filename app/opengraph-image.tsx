import { ImageResponse } from "next/og";

export const alt = "Venaxa — Build Your Network. Earn Your Future.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "radial-gradient(70% 90% at 15% 0%, rgba(198,244,50,0.28) 0%, #0B0B0C 60%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "#C6F432",
              color: "#0B0B0C",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 38,
              fontWeight: 900,
            }}
          >
            V
          </div>
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 8 }}>VENAXA</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>Build Your Network.</div>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05, color: "#C6F432" }}>
            Earn Your Future.
          </div>
        </div>
        <div style={{ display: "flex", gap: 36, fontSize: 28, color: "#A1A1AA" }}>
          <span>Skill courses</span>
          <span>Paid micro-tasks</span>
          <span>5-level affiliate network</span>
        </div>
      </div>
    ),
    size,
  );
}
