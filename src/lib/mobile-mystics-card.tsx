/* eslint-disable @next/next/no-img-element -- ImageResponse requires a plain image. */
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import type { CSSProperties } from "react";
import { COUNTDOWN_CARD_SIZES, type CardFormat, type CountdownSnapshot } from "@/lib/countdown-share";
import { MOBILE_MYSTICS_BALL_COUNTDOWN as ball } from "@/lib/mobile-mystics";

const flex: CSSProperties = { display: "flex" };
const pale = "#f3f0ff";
const mist = "#d0c7ff";
let flyerPromise: Promise<string> | undefined;

function getFlyer() {
  flyerPromise ??= sharp(join(process.cwd(), "public", ball.artwork)).resize(650).png().toBuffer()
    .then((bytes) => `data:image/png;base64,${bytes.toString("base64")}`)
    .catch((error) => { flyerPromise = undefined; throw error; });
  return flyerPromise;
}

export async function renderMobileMysticsCard(snapshot: CountdownSnapshot, format: CardFormat, headers?: HeadersInit) {
  const flyer = await getFlyer();
  const size = COUNTDOWN_CARD_SIZES[format];
  const wide = format === "preview";
  const story = format === "story";
  const square = format === "square";
  const posterWidth = wide ? 346 : story ? 650 : square ? 410 : 500;
  const posterHeight = Math.round(posterWidth * ball.artworkSize.height / ball.artworkSize.width);
  return new ImageResponse(
    <div style={{ ...flex, width: "100%", height: "100%", position: "relative", overflow: "hidden", color: pale, background: "linear-gradient(143deg, #080d28 0%, #1d1b4b 53%, #2d154d 100%)" }}>
      <div style={{ ...flex, position: "absolute", top: 23, left: 23, width: size.width - 46, height: size.height - 46, border: "1px solid #7768be", borderRadius: 32 }} />
      <div style={{ ...flex, position: "absolute", top: wide ? 53 : story ? 214 : 48, bottom: wide ? 53 : story ? 214 : 48, left: wide ? 66 : 72, right: wide ? 66 : 72, alignItems: "center", justifyContent: "center", flexDirection: wide ? "row" : "column", gap: wide ? 48 : story ? 38 : 26 }}>
        <img src={flyer} alt={ball.artworkAlt} width={posterWidth} height={posterHeight} style={{ flexShrink: 0, border: "2px solid #ad98f6", borderRadius: 17 }} />
        <div style={{ ...flex, width: wide ? 630 : "100%", flexDirection: "column", alignItems: wide ? "flex-start" : "center", gap: wide || square ? 12 : 18 }}>
          <div style={{ ...flex, color: mist, fontSize: wide ? 21 : story ? 30 : 25, fontWeight: 700, letterSpacing: 3 }}>34TH ANNUAL BALL</div>
          <div style={{ ...flex, fontSize: wide ? 53 : story ? 75 : 61, fontWeight: 700, letterSpacing: -2, lineHeight: 1 }}>Mobile Mystics 2027 Ball</div>
          <div style={{ ...flex, fontSize: wide ? 27 : story ? 39 : 32, fontWeight: 700 }}>{snapshot.event.fullDateLabel}</div>
          <div style={{ ...flex, color: mist, fontSize: wide ? 23 : story ? 29 : 25 }}>{ball.venue}</div>
          {snapshot.expired ? (
            <div style={{ ...flex, color: mist, fontSize: wide ? 33 : 43, fontWeight: 700 }}>Scheduled start reached</div>
          ) : (
            <div style={{ ...flex, width: "100%", gap: wide ? 9 : 14 }}>
              {(["days", "hours", "minutes", "seconds"] as const).map((unit) => (
                <div key={unit} style={{ ...flex, flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, border: "1px solid #8070c5", borderRadius: 14, background: "#101434", padding: wide || square ? "9px 3px" : "15px 4px" }}>
                  <div style={{ ...flex, fontSize: wide ? 55 : story ? 86 : square ? 62 : 73, fontWeight: 700, lineHeight: 1 }}>{String(snapshot[unit]).padStart(2, "0")}</div>
                  <div style={{ ...flex, color: mist, fontSize: wide ? 17 : story ? 25 : 21, fontWeight: 700, letterSpacing: 1 }}>{unit.toUpperCase()}</div>
                </div>
              ))}
            </div>
          )}
          <div style={{ ...flex, flexDirection: "column", alignItems: wide ? "flex-start" : "center", gap: 4, fontSize: wide ? 20 : story ? 27 : 23, color: mist }}>
            <div style={flex}>Countdown as of {snapshot.dateLabel}</div>
            <div style={{ ...flex, color: pale, fontWeight: 700 }}>Live countdown on MG251.xyz</div>
          </div>
        </div>
      </div>
    </div>,
    { ...size, headers }
  );
}
