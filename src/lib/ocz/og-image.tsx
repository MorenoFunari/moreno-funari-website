import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

import { oczConfig } from "@/config/ocz";

export const oczOgSize = { width: 1200, height: 630 };

/** Co-branded share image generated from the page title (MF palette, AleSeven accent). */
export async function oczOgImage({ kicker, title, accent, subtitle }: { kicker: string; title: string; accent?: string; subtitle: string }) {
  // Authentic repository photo of Moreno, already used for the Percorsi share image.
  const portrait = await readFile(join(process.cwd(), "public/images/og/percorsi-moreno.jpg"));
  const ale = oczConfig.aleSeven.colors;
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#071c2d", color: "#fffdf8", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 760, padding: "56px 56px 48px" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", width: 84, height: 8, background: "#b7d52a", marginBottom: 30 }} />
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 3, textTransform: "uppercase", color: "#b9c6cc" }}>{kicker}</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 80, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2, marginTop: 22 }}>
            <span>{title}</span>
            {accent ? <span style={{ color: "#b7d52a" }}>{accent}</span> : null}
          </div>
          <p style={{ fontSize: 30, lineHeight: 1.35, marginTop: 28, marginBottom: 0, maxWidth: 640, color: "#e6ece9" }}>{subtitle}</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", fontSize: 26, borderTop: "1px solid #49606d", paddingTop: 22 }}>
          <span>Moreno Funari</span>
          <span style={{ color: ale.accent, margin: "0 14px", fontSize: 30 }}>×</span>
          <span>AleSeven</span>
        </div>
      </div>
      <div style={{ display: "flex", width: 440, height: 630, borderLeft: "6px solid #b7d52a" }}>
        {/* ImageResponse requires a native image with embedded bytes. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/jpeg;base64,${portrait.toString("base64")}`} alt="" width={434} height={630} style={{ objectFit: "cover" }} />
      </div>
    </div>,
    oczOgSize,
  );
}
