import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

/** Shared OG card: dark field, Google-colored brackets, big title. */
export function ogCard({ kicker, title, meta }: { kicker: string; title: string; meta?: string }) {
  const colors = ["#4285F4", "#EA4335", "#FBBC04", "#34A853"];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#050607", color: "#eef0f3", padding: 72, position: "relative" }}>
        <div style={{ position: "absolute", top: -200, right: -150, width: 700, height: 700, borderRadius: 700, background: "radial-gradient(circle, rgba(66,133,244,0.35), transparent 65%)", display: "flex" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="96" height="48" viewBox="0 0 120 60">
            <g strokeLinecap="round" strokeWidth="11" fill="none">
              <line x1="14" y1="30" x2="42" y2="10" stroke="#EA4335" />
              <line x1="14" y1="30" x2="42" y2="50" stroke="#4285F4" />
              <line x1="106" y1="30" x2="78" y2="10" stroke="#FBBC04" />
              <line x1="106" y1="30" x2="78" y2="50" stroke="#34A853" />
            </g>
          </svg>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 28, fontWeight: 700 }}>GDG on Campus EPITA</span>
            <span style={{ fontSize: 18, color: "#9aa0a6", letterSpacing: 4 }}>{kicker.toUpperCase()}</span>
          </div>
        </div>
        <div style={{ display: "flex", fontSize: title.length > 60 ? 60 : 78, fontWeight: 700, letterSpacing: -2, lineHeight: 1.02, maxWidth: 1000 }}>{title}</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 26, color: "#9aa0a6" }}>{meta ?? ""}</span>
          <div style={{ display: "flex", height: 8, width: 240, borderRadius: 8, overflow: "hidden" }}>
            {colors.map((c) => <div key={c} style={{ flex: 1, background: c, display: "flex" }} />)}
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
