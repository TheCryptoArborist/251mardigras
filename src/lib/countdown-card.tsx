import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import type { CSSProperties } from "react";
import { COUNTDOWN_CARD_SIZES, formatCountdownRemaining, getSocietyCountdown, type CardFormat, type CountdownSnapshot } from "@/lib/countdown-share";

import { PARADE_SHARE_BANNER_PATH, PARADE_SHARE_BANNER_RATIO } from "@/lib/brand";

import { MG251_YOUTUBE_HANDLE } from "@/lib/social-links";
import { getParadeSocietyLogo } from "@/lib/parade-society-logos";
import { renderFantasyIslandCard } from "@/lib/fantasy-island-card";

import { MOBILE_MYSTICS_BALL_COUNTDOWN } from "@/lib/mobile-mystics";
import { renderMobileMysticsCard } from "@/lib/mobile-mystics-card";

const purple = "#34125f";
const purpleDark = "#21083f";
const purpleDeep = "#17042f";
const gold = "#ffc928";
const goldShade = "#d69b16";
const cream = "#fffaf0";
const goldSoft = "#fff4cf";
const flex: CSSProperties = { display: "flex" };
let bannerDataPromise: Promise<string> | undefined;

function getShareBanner() {
  bannerDataPromise ??= readFile(join(process.cwd(), "public", PARADE_SHARE_BANNER_PATH))
    .then((buffer) => `data:image/jpeg;base64,${buffer.toString("base64")}`)
    .catch((error) => { bannerDataPromise = undefined; throw error; });
  return bannerDataPromise;
}

const societyLogos = new Map<string, Promise<string>>();

function getSocietyLogo(path: string) {
  let logo = societyLogos.get(path);
  if (!logo) {
    // Preserve the site's logo as displayed, including the SVG's aspect ratio.
    logo = sharp(join(process.cwd(), "public", path), { density: 216 })
      .png()
      .toBuffer()
      .then((buffer) => `data:image/png;base64,${buffer.toString("base64")}`)
      .catch((error) => { societyLogos.delete(path); throw error; });
    societyLogos.set(path, logo);
  }
  return logo;
}

// Only resolve assets from the same trusted catalog used by the schedule. Never
// accept a file path from share URL parameters or use seasonal/theme artwork.
const paradeLogoData = new Map<string, Promise<string>>();

async function loadParadeEmblem(snapshot: CountdownSnapshot) {
  const { paradeId, name } = snapshot.event;
  if (!paradeId) return undefined;
  const emblem = getParadeSocietyLogo({ id: paradeId, name });
  if (!emblem) return undefined;
  let pending = paradeLogoData.get(emblem.src);
  if (!pending) {
    pending = sharp(join(process.cwd(), "public", emblem.src), { limitInputPixels: 20_000_000 })
      .resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer()
      .then((bytes) => `data:image/png;base64,${bytes.toString("base64")}`)
      .catch((error) => { paradeLogoData.delete(emblem.src); throw error; });
    paradeLogoData.set(emblem.src, pending);
  }
  try {
    return { ...emblem, image: await pending };
  } catch {
    // A missing image must never prevent someone from sharing parade details.
    return undefined;
  }
}

type ParadeEmblem = NonNullable<Awaited<ReturnType<typeof loadParadeEmblem>>>;

export async function renderCountdownCard(snapshot: CountdownSnapshot, format: CardFormat, headers?: HeadersInit) {
  const society = snapshot.event.societyId ? getSocietyCountdown(snapshot.event.societyId, snapshot.event.theme, snapshot.event.milestone) : undefined;
  if (society === MOBILE_MYSTICS_BALL_COUNTDOWN) return renderMobileMysticsCard(snapshot, format, headers);
  if (snapshot.event.paradeId) {
    const emblem = await loadParadeEmblem(snapshot);
    const responseHeaders = new Headers(headers);
    responseHeaders.set("X-Countdown-Parade-Logo", emblem?.src ?? "none");
    const size = COUNTDOWN_CARD_SIZES[format];
    return new ImageResponse(
      <div style={{ ...flex, width: "100%", height: "100%", position: "relative", overflow: "hidden", background: `linear-gradient(145deg, ${purpleDeep} 0%, ${purple} 52%, ${purpleDark} 100%)`, color: cream, fontFamily: "sans-serif" }}>
        <CardDecorations width={size.width} height={size.height} />
        <IndividualParadeCard snapshot={snapshot} emblem={emblem} format={format} />
      </div>,
      { ...size, headers: responseHeaders }
    );
  }
  const artwork = await (society ? getSocietyLogo(society.logoPath) : getShareBanner());
  if (snapshot.event.theme === "fantasy-island") return renderFantasyIslandCard(snapshot, format, artwork, headers);
  const size = COUNTDOWN_CARD_SIZES[format];

  return new ImageResponse(
    <div style={{ ...flex, width: "100%", height: "100%", position: "relative", overflow: "hidden", background: `linear-gradient(145deg, ${purpleDeep} 0%, ${purple} 52%, ${purpleDark} 100%)`, color: cream, fontFamily: "sans-serif" }}>
      <CardDecorations width={size.width} height={size.height} />
      {society
        ? <SocietyCard snapshot={snapshot} logo={artwork} logoAlt={society.logoAlt} format={format} />
        : format === "preview"
          ? <PreviewCard snapshot={snapshot} banner={artwork} />
          : <PortraitCard snapshot={snapshot} banner={artwork} format={format} />}
    </div>,
    { ...size, headers }
  );
}

function CardDecorations({ width, height }: { width: number; height: number }) {
  const beadPaths = width > height ? [
    `M -55 -35 C 110 25, 335 50, 505 -65`,
    `M ${width - 420} -65 C ${width - 230} 50, ${width - 30} 25, ${width + 60} -35`,
    `M -55 ${height + 35} C 110 ${height - 25}, 335 ${height - 50}, 505 ${height + 65}`,
    `M ${width - 420} ${height + 65} C ${width - 230} ${height - 50}, ${width - 30} ${height - 25}, ${width + 60} ${height + 35}`
  ] : [
    `M -55 0 C 110 130, 335 135, 505 -65`,
    `M ${width - 420} -65 C ${width - 230} 150, ${width - 30} 145, ${width + 60} -5`,
    `M -65 ${height - 130} C 80 ${height + 15}, 260 ${height + 20}, 400 ${height + 50}`,
    `M ${width - 430} ${height + 55} C ${width - 230} ${height - 100}, ${width - 35} ${height - 95}, ${width + 65} ${height - 10}`
  ];
  const confetti = [
    [0.035, 0.18, 24], [0.965, 0.22, -32], [0.055, 0.34, -24], [0.945, 0.39, 36],
    [0.035, 0.56, 34], [0.965, 0.62, -22], [0.060, 0.77, -34], [0.940, 0.82, 24],
    [0.235, 0.035, 28], [0.735, 0.030, -30], [0.165, 0.960, -28], [0.660, 0.965, 32]
  ];

  return (
    <>
      <div style={{ ...flex, position: "absolute", top: 20, left: 20, width: width - 40, height: height - 40, border: "1px solid rgba(255,201,40,0.28)", borderRadius: 34 }} />
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", top: 0, left: 0 }}>
        <defs>
          <linearGradient id="bead-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={goldSoft} />
            <stop offset="45%" stopColor={gold} />
            <stop offset="100%" stopColor={goldShade} />
          </linearGradient>
        </defs>
        {beadPaths.map((path, index) => (
          <g key={path} opacity={index < 2 ? 0.8 : 0.65}>
            <path d={path} fill="none" stroke={goldShade} strokeWidth="2" />
            <path d={path} fill="none" stroke="url(#bead-gold)" strokeWidth={index % 2 === 0 ? 14 : 11} strokeDasharray={index % 2 === 0 ? "0 24" : "0 20"} strokeLinecap="round" />
          </g>
        ))}
        {confetti.map(([x, y, rotation], index) => (
          <g key={index} transform={`translate(${width * x} ${height * y}) rotate(${rotation})`} opacity={index % 3 === 0 ? 0.9 : 0.65}>
            {index % 3 === 0
              ? <path d="M 0 -12 L 3 -3 L 12 0 L 3 3 L 0 12 L -3 3 L -12 0 L -3 -3 Z" fill={gold} />
              : <rect x="-4" y="-12" width="8" height="24" rx="2" fill={index % 3 === 1 ? cream : goldShade} />}
          </g>
        ))}
      </svg>
    </>
  );
}

function IndividualParadeCard({ snapshot, emblem, format }: { snapshot: CountdownSnapshot; emblem?: ParadeEmblem; format: CardFormat }) {
  const wide = format === "preview";
  const story = format === "story";
  const square = format === "square";
  const { event } = snapshot;
  const mark = wide ? 232 : story ? 344 : square ? 216 : 278;
  const lines = eventNameLines(event.name, wide && emblem ? 25 : 28);
  const titleSize = wide ? (lines.length > 1 ? 54 : 58) : story ? (lines.length > 1 ? 76 : 80) : square ? (lines.length > 1 ? 55 : 60) : (lines.length > 1 ? 64 : 70);
  const titleAlign = wide && emblem ? "flex-start" : "center";
  const textAlign = wide && emblem ? "left" : "center";
  const timeAndRoute = event.route ? `${event.timeLabel} • ${event.route}` : event.timeLabel;
  const showNumbers = snapshot.hasScheduledTime && !snapshot.expired && snapshot.totalMilliseconds >= 60_000;

  return (
    <div style={{ ...flex, position: "absolute", top: wide ? 34 : story ? 205 : square ? 48 : 64, bottom: wide ? 34 : story ? 220 : square ? 48 : 64, left: wide ? 68 : 82, right: wide ? 68 : 82, flexDirection: "column", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ ...flex, color: goldSoft, fontWeight: 700, fontSize: wide ? 22 : story ? 34 : 28, letterSpacing: wide ? 3 : 4 }}>MOBILE MARDI GRAS 2027</div>
      <div style={{ ...flex, width: "100%", alignItems: "center", justifyContent: "center", flexDirection: wide ? "row" : "column", gap: wide ? 42 : story ? 40 : square ? 22 : 30, flexShrink: 0 }}>
        {emblem && (
          <div style={{ ...flex, width: mark, height: mark, flexShrink: 0, alignItems: "center", justifyContent: "center", borderRadius: wide ? 26 : 36, background: cream, border: `4px solid ${gold}` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={emblem.image} width={mark - 28} height={mark - 28} alt={`${emblem.name} emblem`} />
          </div>
        )}
        <div style={{ ...flex, flexDirection: "column", alignItems: titleAlign, textAlign, width: wide && emblem ? 780 : "100%", flexShrink: 1, minWidth: 0, gap: wide ? 12 : story ? 24 : square ? 11 : 16 }}>
          <div style={{ ...flex, width: "100%", flexDirection: "column", alignItems: titleAlign, fontSize: titleSize, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.8 }}>
            {lines.map((line, index) => <div key={index} style={flex}>{line}</div>)}
          </div>
          <div style={{ ...flex, color: goldSoft, fontWeight: 700, fontSize: wide ? 30 : story ? 44 : square ? 34 : 40 }}>{event.dateLabel}</div>
          <div style={{ ...flex, color: cream, fontSize: wide ? 27 : story ? 37 : square ? 29 : 34, fontWeight: 700 }}>{timeAndRoute}</div>
        </div>
      </div>
      <div style={{ ...flex, width: "100%", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(23,4,47,0.62)", border: "1px solid rgba(255,201,40,0.45)", borderRadius: wide ? 22 : 30, padding: wide ? "10px 30px" : story ? "24px 24px" : "16px 20px", gap: wide ? 5 : 10 }}>
        {showNumbers ? (
          <div style={{ ...flex, width: "100%", flexDirection: "column", alignItems: "center", gap: wide ? 4 : 12 }}>
            <div style={{ ...flex, fontSize: wide ? 17 : story ? 26 : 20, color: goldSoft, fontWeight: 700, letterSpacing: 2 }}>COUNTDOWN TO PARADE</div>
            <div style={{ ...flex, width: "100%", justifyContent: "space-around" }}>
              {[
                { label: "DAYS", value: String(snapshot.days) },
                { label: "HOURS", value: String(snapshot.hours).padStart(2, "0") },
                { label: "MINUTES", value: String(snapshot.minutes).padStart(2, "0") }
              ].map(({ label, value }) => (
                <div key={label} style={{ ...flex, alignItems: "center", justifyContent: "center", flex: 1, minWidth: 0, gap: wide ? 10 : 12 }}>
                  <div style={{ ...flex, color: gold, fontSize: wide ? 52 : story ? 79 : square ? 52 : 64, lineHeight: 1, fontWeight: 700 }}>{value}</div>
                  <div style={{ ...flex, color: cream, fontSize: wide ? 18 : story ? 24 : square ? 17 : 20, fontWeight: 700 }}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ ...flex, color: gold, fontWeight: 700, textAlign: "center", fontSize: wide ? 34 : story ? 54 : square ? 38 : 45 }}>{formatCountdownRemaining(snapshot)}</div>
        )}
        <div style={{ ...flex, color: goldSoft, fontSize: wide ? 15 : story ? 24 : square ? 17 : 20 }}>{snapshot.hasScheduledTime ? "Countdown" : "Details"} as of {snapshot.dateLabel}</div>
      </div>
      <div style={{ ...flex, width: "100%", alignItems: "center", flexDirection: wide ? "row" : "column", justifyContent: "space-between", gap: wide ? 20 : story ? 14 : 10, borderTop: "1px solid rgba(255,201,40,0.35)", paddingTop: wide ? 12 : story ? 24 : 16 }}>
        <div style={{ ...flex, color: gold, fontWeight: 700, fontSize: wide ? 44 : story ? 84 : square ? 53 : 66, lineHeight: 1, letterSpacing: -2 }}>MG251.xyz</div>
        <div style={{ ...flex, color: cream, fontWeight: 700, fontSize: wide ? 21 : story ? 30 : square ? 24 : 27 }}>Watch live on YouTube • {MG251_YOUTUBE_HANDLE}</div>
      </div>
    </div>
  );
}

function SocietyCard({ snapshot, logo, logoAlt, format }: { snapshot: CountdownSnapshot; logo: string; logoAlt: string; format: CardFormat }) {
  const wide = format === "preview";
  const story = format === "story";
  const square = format === "square";
  const mark = wide ? 254 : story ? 368 : square ? 250 : 320;
  const event = snapshot.event;
  const reveal = event.milestone === "theme-reveal";
  const accent = reveal ? "#e5c5ff" : gold;
  const title = event.milestone === "ball" ? "77th Annual Ball" : reveal ? "Theme Reveal" : event.name;
  const showNumbers = !snapshot.expired && (event.milestone || snapshot.totalMilliseconds >= 60_000);
  return (
    <div style={{ ...flex, position: "absolute", top: wide ? 70 : story ? 238 : square ? 75 : 105, bottom: wide ? 62 : story ? 238 : square ? 73 : 100, left: wide ? 76 : 82, right: wide ? 76 : 82, alignItems: "center", flexDirection: wide ? "row" : "column", justifyContent: "center", gap: wide ? 58 : story ? 55 : square ? 28 : 36 }}>
      <div style={{ ...flex, width: mark, height: mark, alignItems: "center", justifyContent: "center", flexShrink: 0, background: cream, border: `4px solid ${accent}`, borderRadius: wide ? 32 : 45 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} width={mark - 24} height={mark - 24} alt={logoAlt} />
      </div>
      <div style={{ ...flex, width: wide ? 672 : "100%", flexDirection: "column", alignItems: wide ? "flex-start" : "center", textAlign: wide ? "left" : "center", gap: wide ? 15 : story ? 34 : 23 }}>
        <div style={{ ...flex, color: goldSoft, fontWeight: 700, fontSize: wide ? 21 : story ? 30 : 24, letterSpacing: wide ? 3 : 4 }}>{event.milestone ? "THE ETRUSCANS • 2028 BALL" : "MOBILE MARDI GRAS 2027"}</div>
        <div style={{ ...flex, flexDirection: "column", alignItems: wide ? "flex-start" : "center", fontSize: wide ? 53 : story ? 72 : square ? 59 : 66, fontWeight: 700, lineHeight: 1.06, letterSpacing: -1.7 }}>
          {eventNameLines(title).map((line) => <div key={line} style={flex}>{line}</div>)}
        </div>
        <div style={{ ...flex, color: goldSoft, fontSize: wide ? 28 : story ? 38 : 32, fontWeight: 700 }}>{event.fullDateLabel}</div>
        {showNumbers ? (
          <div style={{ ...flex, width: "100%", gap: wide ? 12 : 18 }}>
            {[
              { value: String(snapshot.days), label: "DAYS" },
              { value: String(snapshot.hours).padStart(2, "0"), label: "HOURS" },
              { value: String(snapshot.minutes).padStart(2, "0"), label: "MINUTES" },
              ...(event.milestone ? [{ value: String(snapshot.seconds).padStart(2, "0"), label: "SECONDS" }] : [])
            ].map(({ value, label }) => (
              <div key={label} style={{ ...flex, flex: 1, flexDirection: "column", alignItems: "center", padding: wide ? "10px 5px" : story ? "22px 8px" : "16px 8px", border: reveal ? "1px solid rgba(229,197,255,0.48)" : "1px solid rgba(255,201,40,0.45)", borderRadius: wide ? 15 : 22, background: "rgba(23,4,47,0.65)" }}>
                <div style={{ ...flex, color: accent, fontWeight: 700, fontSize: wide ? 72 : story ? 112 : 90, lineHeight: 1 }}>{value}</div>
                <div style={{ ...flex, marginTop: 5, color: cream, fontWeight: 700, fontSize: wide ? 17 : story ? 27 : 22, letterSpacing: 2 }}>{label}</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ ...flex, color: gold, fontSize: wide ? 38 : 52, fontWeight: 700 }}>{formatCountdownRemaining(snapshot)}</div>
        )}
        <div style={{ ...flex, flexDirection: "column", alignItems: wide ? "flex-start" : "center", gap: wide ? 5 : 9 }}>
          <div style={{ ...flex, fontSize: wide ? 20 : story ? 32 : 25, color: goldSoft }}>Countdown as of {snapshot.dateLabel}</div>
          <div style={{ ...flex, fontSize: wide ? 23 : story ? 32 : 27, fontWeight: 700 }}>Live countdown on MG251.xyz</div>
        </div>
      </div>
    </div>
  );
}

function ShareBanner({ banner, width }: { banner: string; width: number }) {
  // The export embeds the complete artwork at its original aspect ratio.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={banner} width={width} height={Math.round(width / PARADE_SHARE_BANNER_RATIO)} alt="Mardi Gras - Mobile, Alabama" style={{ flexShrink: 0 }} />;
}

function eventNameLines(name: string, maxLength = 34) {
  if (name.length <= maxLength) return [name];
  const words = name.split(/\s+/);
  let split = 1;
  let difference = Number.POSITIVE_INFINITY;
  for (let index = 1; index < words.length; index++) {
    const candidate = Math.abs(words.slice(0, index).join(" ").length - words.slice(index).join(" ").length);
    if (candidate < difference) {
      split = index;
      difference = candidate;
    }
  }
  return words.length > 1 ? [words.slice(0, split).join(" "), words.slice(split).join(" ")] : [name];
}

function PosterHeadline({ snapshot, format }: { snapshot: CountdownSnapshot; format: CardFormat }) {
  const wide = format !== "story";
  const story = format === "story";
  const underMinute = snapshot.hasScheduledTime && !snapshot.expired && snapshot.totalMilliseconds < 60_000;
  const first = snapshot.expired ? "MAKE YOUR" : !snapshot.hasScheduledTime ? "SAVE THE" : underMinute ? "IT’S ALMOST" : "THE COUNTDOWN";
  const second = snapshot.expired ? "PARADE PLANS" : !snapshot.hasScheduledTime ? "PARADE DATE" : underMinute ? "PARADE TIME!" : "IS ON!";

  return (
    <div style={{ ...flex, width: "100%", flexDirection: "column", alignItems: "center", textAlign: "center", fontWeight: 700, lineHeight: 1.02, letterSpacing: wide ? -1.5 : -2 }}>
      {wide ? (
        <div style={{ ...flex, fontSize: format === "feed" ? 56 : format === "preview" ? 54 : 55, color: cream, WebkitTextStroke: `1.5px ${cream}` }}>{first} {second}</div>
      ) : (
        <div style={{ ...flex, width: "100%", flexDirection: "column", alignItems: "center" }}>
          <div style={{ ...flex, fontSize: story ? 70 : 61, color: cream, WebkitTextStroke: `1.5px ${cream}` }}>{first}</div>
          <div style={{ ...flex, marginTop: 5, fontSize: story ? 108 : 92, color: gold, WebkitTextStroke: `2px ${gold}` }}>{second}</div>
        </div>
      )}
    </div>
  );
}

function CountdownNumbers({ snapshot, format }: { snapshot: CountdownSnapshot; format: CardFormat }) {
  const preview = format === "preview";
  const story = format === "story";
  const square = format === "square";
  const underMinute = snapshot.totalMilliseconds < 60_000;

  if (!snapshot.hasScheduledTime || snapshot.expired || underMinute) {
    return (
      <div style={{ ...flex, flexDirection: "column", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", textAlign: "center" }}>
        <div style={{ ...flex, maxWidth: preview ? 570 : 800, fontSize: preview ? 53 : square ? 65 : story ? 86 : 78, fontWeight: 700, lineHeight: 1.12, letterSpacing: -2, color: gold, WebkitTextStroke: `1.5px ${gold}` }}>{formatCountdownRemaining(snapshot)}</div>
        <div style={{ ...flex, marginTop: preview ? 18 : 24, fontSize: preview ? 21 : square ? 24 : 29, color: goldSoft }}>{snapshot.expired ? "Check the latest parade schedule" : !snapshot.hasScheduledTime ? "See the schedule for updates" : "TO THE SCHEDULED START"}</div>
      </div>
    );
  }

  return (
    <div style={{ ...flex, alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
      <div style={{ ...flex, width: "100%", gap: preview ? 14 : 16 }}>
        {[
          { value: snapshot.days, label: "DAYS" },
          { value: snapshot.hours, label: "HOURS" },
          { value: snapshot.minutes, label: "MINUTES" }
        ].map(({ value, label }) => (
          <div key={label} style={{ ...flex, flex: 1, minWidth: 0, flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <div style={{ ...flex, fontSize: snapshot.days > 99 ? (preview ? 108 : square ? 138 : story ? 160 : 164) : preview ? 142 : square ? 146 : story ? 230 : 204, fontWeight: 700, lineHeight: 1, letterSpacing: preview ? -4 : -7, color: gold, WebkitTextStroke: `${preview ? 2.5 : 3.5}px ${gold}` }}>{label === "DAYS" ? String(value) : String(value).padStart(2, "0")}</div>
            <div style={{ ...flex, marginTop: preview ? 12 : 18, fontSize: preview ? 20 : square ? 25 : 28, fontWeight: 700, letterSpacing: preview ? 2 : 3.5, color: cream, WebkitTextStroke: `0.4px ${cream}` }}>{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PortraitCard({ snapshot, banner, format }: { snapshot: CountdownSnapshot; banner: string; format: Exclude<CardFormat, "preview"> }) {
  const story = format === "story";
  const square = format === "square";
  const { event } = snapshot;
  const longName = event.name.length > 22;
  const nameSize = event.name.length > 34
    ? (story ? 72 : square ? 58 : 64)
    : longName ? (story ? 74 : square ? 50 : 64) : (story ? 84 : square ? 58 : 72);
  const timeAndRoute = event.paradeId && event.route ? `${event.timeLabel} • ${event.route}` : event.timeLabel;

  return (
    <div style={{ ...flex, position: "absolute", top: story ? 200 : square ? 38 : 48, right: story ? 96 : square ? 80 : 88, bottom: story ? 215 : square ? 36 : 52, left: story ? 96 : square ? 80 : 88, flexDirection: "column", alignItems: "center" }}>
      <ShareBanner banner={banner} width={square ? 760 : story ? 888 : 904} />
      <div style={{ ...flex, width: "100%", flexShrink: 0, marginTop: longName ? (story ? 50 : square ? 20 : 30) : (story ? 60 : square ? 24 : 38) }}><PosterHeadline snapshot={snapshot} format={format} /></div>
      <div style={{ ...flex, width: "100%", height: longName ? (story ? 272 : square ? 160 : 220) : (story ? 290 : square ? 174 : 228), marginTop: longName ? (story ? 34 : square ? 14 : 22) : (story ? 46 : square ? 18 : 28), flexShrink: 0 }}>
        <CountdownNumbers snapshot={snapshot} format={format} />
      </div>
      <div style={{ ...flex, alignItems: "center", flexShrink: 0, gap: 16, marginTop: story ? 20 : square ? 16 : 10, color: goldSoft, fontSize: story ? 27 : square ? 22 : 25, fontWeight: 700, letterSpacing: 2, textAlign: "center" }}>
        <div style={{ ...flex, width: square ? 35 : 45, height: 2, background: goldShade }} />
        <span>{event.paradeId ? "MOBILE MARDI GRAS" : "FIRST DOWNTOWN PARADE"}</span>
        <div style={{ ...flex, width: square ? 35 : 45, height: 2, background: goldShade }} />
      </div>
      <div style={{ ...flex, width: "100%", flexDirection: "column", alignItems: "center", marginTop: longName ? (story ? 28 : square ? 18 : 20) : (story ? 42 : square ? 24 : 28), textAlign: "center", flexShrink: 0 }}>
        <div style={{ ...flex, width: "100%", flexDirection: "column", alignItems: "center", fontSize: nameSize, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, WebkitTextStroke: `1px ${cream}` }}>
          {eventNameLines(event.name).map((line, index) => <div key={index} style={{ ...flex, width: "100%", justifyContent: "center" }}>{line}</div>)}
        </div>
        <div style={{ ...flex, marginTop: story ? 24 : square ? 14 : 16, fontSize: story ? 46 : square ? 34 : 40, fontWeight: 700, color: goldSoft }}>{event.dateLabel}</div>
        <div style={{ ...flex, maxWidth: "100%", marginTop: story ? 12 : square ? 8 : 10, fontSize: story ? 40 : square ? 29 : 34, color: cream }}>{timeAndRoute}</div>
      </div>
      <div style={{ ...flex, width: "100%", marginTop: "auto", flexShrink: 0, paddingTop: story ? 30 : square ? 22 : 24, flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <div style={{ ...flex, fontSize: story ? 98 : square ? 58 : 74, fontWeight: 700, lineHeight: 1, letterSpacing: -3, color: gold, WebkitTextStroke: `1px ${gold}` }}>MG251.xyz</div>
        <div style={{ ...flex, marginTop: story ? 22 : square ? 14 : 16, fontSize: story ? 30 : square ? 24 : 26, fontWeight: 700, color: cream }}>Watch the parade live on YouTube • {MG251_YOUTUBE_HANDLE}</div>
        <div style={{ ...flex, marginTop: story ? 26 : square ? 12 : 17, fontSize: story ? 22 : square ? 18 : 20, color: goldSoft }}>{snapshot.hasScheduledTime ? "Countdown" : "Details"} as of {snapshot.dateLabel}</div>
      </div>
    </div>
  );
}

function PreviewCard({ snapshot, banner }: { snapshot: CountdownSnapshot; banner: string }) {
  const { event } = snapshot;
  const timeAndRoute = event.paradeId && event.route ? `${event.timeLabel} • ${event.route}` : event.timeLabel;
  const nameSize = event.name.length > 34 ? 34 : event.name.length > 22 ? 38 : 46;

  return (
    <div style={{ ...flex, position: "absolute", top: 28, right: 64, bottom: 28, left: 64, flexDirection: "column" }}>
      <div style={{ ...flex, alignItems: "center", justifyContent: "space-between" }}>
        <ShareBanner banner={banner} width={420} />
        <div style={{ ...flex, maxWidth: 300, flexDirection: "column", alignItems: "flex-end", textAlign: "right", color: goldSoft }}>
          <div style={{ ...flex, fontSize: 15, letterSpacing: 2 }}>{snapshot.hasScheduledTime ? "COUNTDOWN AS OF" : "DETAILS AS OF"}</div>
          <div style={{ ...flex, marginTop: 7, fontSize: 18 }}>{snapshot.dateLabel}</div>
        </div>
      </div>
      <div style={{ ...flex, width: "100%", marginTop: 10 }}><PosterHeadline snapshot={snapshot} format="preview" /></div>
      <div style={{ ...flex, alignItems: "center", gap: 30, height: 210, marginTop: 8, flexShrink: 0 }}>
        <div style={{ ...flex, width: 620, height: 215, flexShrink: 0 }}><CountdownNumbers snapshot={snapshot} format="preview" /></div>
        <div style={{ ...flex, flex: 1, minWidth: 0, flexDirection: "column" }}>
          <div style={{ ...flex, fontSize: 18, color: goldSoft, fontWeight: 700, letterSpacing: 1.5 }}>{event.paradeId ? "MOBILE MARDI GRAS" : "FIRST DOWNTOWN PARADE"}</div>
          <div style={{ ...flex, width: "100%", flexDirection: "column", marginTop: 16, fontSize: nameSize, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1.5, WebkitTextStroke: `0.7px ${cream}` }}>
            {eventNameLines(event.name).map((line, index) => <div key={index} style={{ ...flex, width: "100%" }}>{line}</div>)}
          </div>
          <div style={{ ...flex, marginTop: 16, fontSize: 30, fontWeight: 700, color: goldSoft }}>{event.dateLabel}</div>
          <div style={{ ...flex, marginTop: 8, fontSize: 27, color: cream }}>{timeAndRoute}</div>
        </div>
      </div>
      <div style={{ ...flex, alignItems: "center", justifyContent: "space-between", marginTop: "auto", paddingTop: 16, borderTop: "1px solid rgba(255,201,40,0.35)" }}>
        <div style={{ ...flex, fontSize: 54, fontWeight: 700, lineHeight: 1, color: gold, letterSpacing: -2, WebkitTextStroke: `0.8px ${gold}` }}>MG251.xyz</div>
        <div style={{ ...flex, maxWidth: 610, fontSize: 23, fontWeight: 700, color: cream }}>Watch the parade live on YouTube • {MG251_YOUTUBE_HANDLE}</div>
      </div>
    </div>
  );
}
