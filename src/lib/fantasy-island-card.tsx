/* eslint-disable @next/next/no-img-element -- ImageResponse needs actual images rather than Next Image. */
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import type { CSSProperties } from "react";
import { COUNTDOWN_CARD_SIZES, FANTASY_ISLAND_COUNTDOWN, formatCountdownRemaining, type CardFormat, type CountdownSnapshot } from "@/lib/countdown-share";

const flex: CSSProperties = { display: "flex" };
const sand = "#fff6df";
const gold = "#fadd90";
const mist = "#c7e7de";
let artworkPromise: Promise<string> | undefined;

function getArtwork() {
  // ImageResponse consumes PNG. Preserve the logo's alpha channel when converting it.
  artworkPromise ??= sharp(join(process.cwd(), "public", FANTASY_ISLAND_COUNTDOWN.artwork)).resize(540).png().toBuffer()
    .then((bytes) => `data:image/png;base64,${bytes.toString("base64")}`)
    .catch((error) => { artworkPromise = undefined; throw error; });
  return artworkPromise;
}

export async function renderFantasyIslandCard(snapshot: CountdownSnapshot, format: CardFormat, crest: string, headers?: HeadersInit) {
  const artwork = await getArtwork();
  const size = COUNTDOWN_CARD_SIZES[format];
  const wide = format === "preview";
  const story = format === "story";
  const compact = format === "square";
  const crestSize = wide ? 68 : story ? 98 : compact ? 68 : 84;
  const artworkSize = wide ? 370 : story ? 520 : compact ? 322 : 425;
  const haloSize = Math.round(artworkSize * 1.05);
  const contentWidth = wide ? 620 : 904;
  const verticalInset = wide ? 54 : story ? 232 : compact ? 64 : 82;
  const horizontalInset = wide ? 72 : 88;

  return new ImageResponse(
    <div style={{ ...flex, width: "100%", height: "100%", position: "relative", overflow: "hidden", color: sand, background: "linear-gradient(143deg, #082a32 0%, #19575a 55%, #092d40 100%)" }}>
      <div style={{ ...flex, position: "absolute", top: 24, left: 24, width: size.width - 48, height: size.height - 48, border: "1px solid rgba(250,221,144,0.44)", borderRadius: 34 }} />
      <svg width={size.width} height={wide ? 111 : 168} viewBox="0 0 1080 168" preserveAspectRatio="none" style={{ position: "absolute", left: 0, bottom: 0 }}>
        <path d="M-20 109C124 57 273 170 497 98S908 20 1100 99M-20 126C124 74 273 187 497 115S908 37 1100 116M-20 143C124 91 273 204 497 132S908 54 1100 133" fill="none" stroke="#90c9b5" strokeWidth="2" opacity="0.5" />
      </svg>
      <div style={{ ...flex, position: "absolute", top: verticalInset, bottom: verticalInset, left: horizontalInset, right: horizontalInset, flexDirection: wide ? "row" : "column", justifyContent: "center", alignItems: "center", gap: wide ? 54 : story ? 45 : compact ? 24 : 34 }}>
        <div style={{ ...flex, position: "relative", flexShrink: 0, width: artworkSize, height: artworkSize, alignItems: "center", justifyContent: "center" }}>
          <div aria-hidden="true" style={{ ...flex, position: "absolute", top: (artworkSize - haloSize) / 2, left: (artworkSize - haloSize) / 2, width: haloSize, height: haloSize, borderRadius: "50%", background: "rgba(250,202,128,0.17)", border: "1px solid rgba(250,221,144,0.26)" }} />
          <img src={artwork} alt={FANTASY_ISLAND_COUNTDOWN.artworkAlt} width={artworkSize} height={artworkSize} />
        </div>
        <div style={{ ...flex, width: contentWidth, flexShrink: 0, flexDirection: "column", alignItems: wide ? "flex-start" : "center", textAlign: wide ? "left" : "center", gap: wide ? 14 : story ? 27 : compact ? 15 : 22 }}>
          <div style={{ ...flex, gap: wide ? 13 : 17, alignItems: "center", justifyContent: wide ? "flex-start" : "center" }}>
            <div style={{ ...flex, background: sand, border: `2px solid ${gold}`, borderRadius: "50%", padding: 5, flexShrink: 0 }}>
              <img src={crest} alt={FANTASY_ISLAND_COUNTDOWN.logoAlt} width={crestSize} height={crestSize} />
            </div>
            <span style={{ ...flex, fontSize: wide ? 20 : story ? 27 : compact ? 21 : 24, fontWeight: 700, letterSpacing: wide ? 1.7 : 2.2, color: mist }}>76TH ETRUSCANS MYSTIC SOCIETY BALL</span>
          </div>
          <div style={{ ...flex, color: gold, fontSize: wide ? 76 : story ? 111 : compact ? 88 : 102, lineHeight: 1, letterSpacing: -3.5, fontWeight: 700 }}>Fantasy Island</div>
          <div style={{ ...flex, color: sand, fontSize: wide ? 26 : story ? 37 : compact ? 26 : 32, fontWeight: 700 }}>{snapshot.event.fullDateLabel}</div>
          {!snapshot.expired && snapshot.totalMilliseconds >= 60_000 ? (
            <div style={{ ...flex, width: "100%", gap: wide ? 12 : 15 }}>
              {[
                { label: "DAYS", value: snapshot.days },
                { label: "HOURS", value: snapshot.hours },
                { label: "MINUTES", value: snapshot.minutes }
              ].map(({ value, label }) => (
                <div key={label} style={{ ...flex, flex: 1, flexDirection: "column", alignItems: "center", background: "rgba(6,43,46,0.85)", border: "1px solid rgba(199,231,222,0.42)", borderRadius: 16, padding: wide ? "9px 3px" : story ? "19px 6px" : "12px 5px" }}>
                  <div style={{ ...flex, color: gold, fontSize: wide ? 67 : story ? 100 : compact ? 75 : 87, lineHeight: 1, fontWeight: 700 }}>{String(value).padStart(2, "0")}</div>
                  <div style={{ ...flex, color: mist, fontSize: wide ? 16 : story ? 25 : 20, letterSpacing: 2, marginTop: 5, fontWeight: 700 }}>{label}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ ...flex, color: gold, fontSize: wide ? 38 : compact ? 44 : 52, fontWeight: 700 }}>{formatCountdownRemaining(snapshot)}</div>
          )}
          <div style={{ ...flex, flexDirection: "column", alignItems: wide ? "flex-start" : "center", gap: 5, color: mist, fontSize: wide ? 19 : story ? 29 : compact ? 23 : 25 }}>
            <div style={flex}>Countdown as of {snapshot.dateLabel}</div>
            <div style={{ ...flex, color: sand, fontWeight: 700 }}>Live countdown on MG251.xyz</div>
          </div>
        </div>
      </div>
    </div>,
    { ...size, headers }
  );
}
