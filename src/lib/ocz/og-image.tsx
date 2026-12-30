import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

import { oczConfig } from "@/config/ocz";

export const oczOgSize = { width: 1200, height: 630 };

async function dataUrl(publicPath: string, type: string) {
  const bytes = await readFile(join(process.cwd(), "public", publicPath));
  return `data:${type};base64,${bytes.toString("base64")}`;
}

/**
 * Co-branded share image generated from the page title: the two official
 * logos on identical tiles, MF night blue and lime with AleSeven ink and ivory.
 * No portrait: neither host dominates.
 */
export async function oczOgImage({ kicker, title, accent, subtitle }: { kicker: string; title: string; accent?: string; subtitle: string }) {
  const { mf, aleSeven } = oczConfig.logos;
  const showAleLogo = oczConfig.aleSevenLogoAuthorized || process.env.VERCEL_ENV !== "production";
  const [mfLogo, aleLogo] = await Promise.all([dataUrl(mf.src, "image/png"), showAleLogo ? dataUrl(aleSeven.src, "image/jpeg") : null]);
  const ale = oczConfig.aleSeven.colors;
  const tile = { display: "flex", alignItems: "center", justifyContent: "center", width: 196, height: 196, background: "#ffffff", borderRadius: 24 } as const;
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#071c2d", color: "#fffdf8", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 760, padding: "56px 56px 48px" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", width: 60, height: 8, background: "#b7d52a" }} />
            <div style={{ display: "flex", width: 60, height: 8, background: ale.paper, marginLeft: 8 }} />
          </div>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 3, textTransform: "uppercase", color: "#b9c6cc", marginTop: 30 }}>{kicker}</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 80, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2, marginTop: 22 }}>
            <span>{title}</span>
            {accent ? <span style={{ color: "#b7d52a" }}>{accent}</span> : null}
          </div>
          <p style={{ fontSize: 30, lineHeight: 1.35, marginTop: 28, marginBottom: 0, maxWidth: 640, color: "#e6ece9" }}>{subtitle}</p>
        </div>
        <div style={{ display: "flex", fontSize: 24, borderTop: "1px solid #49606d", paddingTop: 22, color: "#d5dde0" }}>
          Un progetto di Moreno Funari e Alessio Micheli · AleSeven
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 440, height: 630, background: ale.paper, borderLeft: "8px solid #b7d52a" }}>
        {/* ImageResponse requires native images with embedded bytes. */}
        <div style={tile}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" height={168} src={mfLogo} width={134} />
        </div>
        <div style={{ display: "flex", fontSize: 44, color: ale.ink, margin: "14px 0" }}>×</div>
        <div style={tile}>
          {aleLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" height={170} src={aleLogo} width={170} />
          ) : (
            <span style={{ fontSize: 34, fontWeight: 700, color: ale.ink, letterSpacing: 4 }}>ALESEVEN</span>
          )}
        </div>
      </div>
    </div>,
    oczOgSize,
  );
}
