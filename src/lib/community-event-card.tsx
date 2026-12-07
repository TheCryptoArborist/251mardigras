import { readFile, realpath, stat } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import sharp from "sharp";
import type { CSSProperties, ReactNode } from "react";
import societies from "@/app/profile-studio/societies.json";
import type { CommunityEvent } from "@/lib/community-events";
import {
  EVENT_CARD_SIZES,
  buildCommunityEventCanonicalUrl,
  formatCommunityEventShareDate,
  getCommunityEventStatusLabel,
  getDefaultCommunityEventCardStyle,
  type CardFormat,
  type EventCardStyle
} from "@/lib/community-event-share";

const purple = "#34125f";
const purpleDeep = "#1d0b32";
const gold = "#f5c95d";
const cream = "#fffaf0";
const goldSoft = "#e7dcc8";
const flex: CSSProperties = { display: "flex" };
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 20_000_000;
const IMAGE_TIMEOUT_MS = 5_000;
const LOCAL_ART_DIRECTORIES = ["event-flyers", "event-logos", "profile-studio/societies", "mystic-societies", "food-stops"];
const LOGO_PATH = "/images/mardi-gras-mobile-logo.png";

type Artwork = { data: string; width: number; height: number };
type ArtworkKind = "flyer" | "organization" | "brand";
type LoadedArtwork = { image: Artwork | null; failed: boolean };
let brandPromise: Promise<Artwork | null> | undefined;

function allowedRemoteImage(url: URL, uploadPath?: string) {
  if (url.protocol !== "https:" || url.port || url.username || url.password) return false;
  const prefix = url.hostname === "www.jotform.com" ? "/uploads/"
    : uploadPath && url.hostname === "files.jotform.com" ? "/jufs/" : null;
  if (!prefix || !url.pathname.startsWith(prefix)) return false;
  if (uploadPath === undefined) return true;
  try {
    return decodeURIComponent(url.pathname.slice(prefix.length)) === uploadPath;
  } catch {
    return false;
  }
}

async function readRemoteImage(source: string) {
  let url = new URL(source);
  if (!allowedRemoteImage(url)) throw new Error("Artwork source is not allowed");
  // A Jotform redirect may select only the identical upload on its file host.
  const uploadPath = decodeURIComponent(url.pathname.slice("/uploads/".length));
  const signal = AbortSignal.timeout(IMAGE_TIMEOUT_MS);
  for (let redirects = 0; redirects <= 2; redirects++) {
    if (!allowedRemoteImage(url, uploadPath)) throw new Error("Artwork source is not allowed");
    const response = await fetch(url, { signal, redirect: "manual", cache: "no-store" });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location || redirects === 2) throw new Error("Artwork redirect is unavailable");
      url = new URL(location, url);
      continue;
    }
    if (!response.ok || !response.body) throw new Error("Artwork is unavailable");
    if (Number(response.headers.get("content-length")) > MAX_IMAGE_BYTES) {
      await response.body.cancel();
      throw new Error("Artwork is too large");
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > MAX_IMAGE_BYTES) throw new Error("Artwork is too large");
        chunks.push(value);
      }
    } catch (error) {
      await reader.cancel().catch(() => undefined);
      throw error;
    } finally {
      reader.releaseLock();
    }
    return Buffer.concat(chunks, length);
  }
  throw new Error("Artwork is unavailable");
}

async function readLocalImage(source: string) {
  const path = decodeURIComponent(source);
  if (/[\\\0?#]/.test(path) || path.split("/").some((part) => part === "." || part === "..")) {
    throw new Error("Artwork path is not allowed");
  }
  const folder = LOCAL_ART_DIRECTORIES.find((directory) => path.startsWith(`/images/${directory}/`));
  if (!folder && path !== LOGO_PATH) throw new Error("Artwork path is not allowed");
  const directory = await realpath(join(process.cwd(), "public/images", folder ?? ""));
  const file = await realpath(resolve(process.cwd(), "public", `.${path}`));
  if (!file.startsWith(`${directory}${sep}`)) throw new Error("Artwork path is not allowed");
  const details = await stat(file);
  if (!details.isFile() || details.size > MAX_IMAGE_BYTES) throw new Error("Artwork is unavailable");
  const bytes = await readFile(file);
  if (bytes.byteLength > MAX_IMAGE_BYTES) throw new Error("Artwork is too large");
  return bytes;
}

async function loadImage(source: string): Promise<Artwork> {
  const local = source.startsWith("/");
  const bytes = local ? await readLocalImage(source) : await readRemoteImage(source);
  const decoder = sharp(bytes, { limitInputPixels: MAX_IMAGE_PIXELS, animated: false, failOn: "error" });
  const metadata = await decoder.metadata();
  const supported = ["jpeg", "png", "webp", ...(local ? ["svg"] : [])];
  if (!metadata.format || !supported.includes(metadata.format) || !metadata.width || !metadata.height
    || metadata.width > 12_000 || metadata.height > 12_000
    || metadata.width * metadata.height > MAX_IMAGE_PIXELS) {
    throw new Error("Artwork format or dimensions are not supported");
  }
  // Normalize EXIF rotation and image encoding, preserving the full composition.
  // The same contained artwork is used on every output; no crop or tint is applied.
  const { data, info } = await decoder.rotate().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
    .png().toBuffer({ resolveWithObject: true });
  return { data: `data:image/png;base64,${data.toString("base64")}`, width: info.width, height: info.height };
}

function brandLogo() {
  brandPromise ??= loadImage(LOGO_PATH).catch(() => { brandPromise = undefined; return null; });
  return brandPromise;
}

function normalizeSocietyName(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function organizationSources(event: CommunityEvent) {
  const aliases: Record<string, string> = {
    theetruscans: "Etruscans",
    etruscansmysticsociety: "Etruscans",
    mobileareamardigrasassociationmamga: "MAMGA"
  };
  const name = normalizeSocietyName(event.organization);
  const matchName = normalizeSocietyName(aliases[name] ?? event.organization);
  const libraryLogo = societies.find((society) => normalizeSocietyName(society.name) === matchName)?.src;
  // Some older records repeat an entire flyer in the logo field. Prefer the
  // verified society logo, and never pass a complete flyer off as a host logo.
  const explicit = event.organizationLogoUrl && event.organizationLogoUrl !== event.flyerUrl
    && event.organizationLogoUrl !== event.eventArtworkUrl ? event.organizationLogoUrl : undefined;
  return [...new Set([explicit, libraryLogo].filter((source): source is string => Boolean(source)))];
}

async function firstAvailable(sources: string[]): Promise<LoadedArtwork> {
  let failed = false;
  for (const source of sources) {
    try { return { image: await loadImage(source), failed }; }
    catch { failed = true; }
  }
  return { image: null, failed };
}

async function makeQrCode(url: string, maximumSize: number): Promise<Artwork> {
  const modules = QRCode.create(url, { errorCorrectionLevel: "M" }).modules;
  const quiet = 4;
  const scale = Math.max(2, Math.floor(maximumSize / (modules.size + quiet * 2)));
  const size = (modules.size + quiet * 2) * scale;
  // Integer-sized modules remain sharp at their final exported size.
  const pixels = Buffer.alloc(size * size * 3, 255);
  for (let row = 0; row < modules.size; row++) {
    for (let column = 0; column < modules.size; column++) {
      if (!modules.get(row, column)) continue;
      for (let y = 0; y < scale; y++) {
        const start = ((row + quiet) * scale + y) * size * 3 + (column + quiet) * scale * 3;
        pixels.fill(0, start, start + scale * 3);
      }
    }
  }
  const png = await sharp(pixels, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer();
  return { data: `data:image/png;base64,${png.toString("base64")}`, width: size, height: size };
}

export async function renderCommunityEventCard(
  event: CommunityEvent,
  format: CardFormat,
  headers?: HeadersInit,
  style: EventCardStyle = getDefaultCommunityEventCardStyle(event)
) {
  const [brand, flyer, organization, qr] = await Promise.all([
    brandLogo(),
    style === "flyer"
      ? firstAvailable([...new Set([event.flyerUrl, event.eventArtworkUrl].filter((source): source is string => Boolean(source)))])
      : Promise.resolve({ image: null, failed: false }),
    firstAvailable(organizationSources(event)),
    makeQrCode(buildCommunityEventCanonicalUrl(event), format === "preview" ? 150 : 176)
  ]);
  const kind: ArtworkKind = flyer.image ? "flyer" : organization.image ? "organization" : "brand";
  const image = flyer.image ?? organization.image ?? brand;
  const cardHeaders = new Headers(headers);
  cardHeaders.set("Content-Type", "image/png");
  cardHeaders.set("X-Community-Event-Style", style);
  cardHeaders.set("X-Community-Event-Artwork", kind);
  cardHeaders.set("X-Community-Event-Flyer", flyer.image ? "included" : flyer.failed ? "unavailable" : "none");
  if (flyer.failed || organization.failed || !brand) {
    cardHeaders.set("Cache-Control", "no-store");
    cardHeaders.set("Netlify-CDN-Cache-Control", "no-store");
  }
  const response = new ImageResponse(
    <EventCard event={event} format={format} brand={brand} artwork={image} kind={kind} qr={qr} />,
    { ...EVENT_CARD_SIZES[format], headers: cardHeaders }
  );
  // All source images have already been fully decoded by sharp, so corrupt
  // uploads resolve to a complete fallback before any PNG stream is returned.
  const png = await response.arrayBuffer();
  return new Response(png, { headers: response.headers });
}

function CardFrame({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  return (
    <div style={{ ...flex, position: "relative", width, height, overflow: "hidden", background: `linear-gradient(140deg, ${purple} 0%, ${purpleDeep} 82%)`, color: cream, fontFamily: "sans-serif" }}>
      <div style={{ ...flex, position: "absolute", left: 18, top: 18, width: width - 36, height: height - 36, border: "1px solid rgba(245,201,93,0.4)", borderRadius: 24 }} />
      {children}
    </div>
  );
}

function ContainedArtwork({ image, width, height, logo = false }: { image: Artwork | null; width: number; height: number; logo?: boolean }) {
  const inset = logo ? 20 : 8;
  const scale = image ? Math.min((width - inset * 2) / image.width, (height - inset * 2) / image.height) : 1;
  return (
    <div style={{ ...flex, width, height, flexShrink: 0, alignItems: "center", justifyContent: "center", borderRadius: logo ? 26 : 10,
      background: logo ? "#fffaf0" : "rgba(0,0,0,0.16)", border: logo ? "1px solid rgba(245,201,93,0.55)" : "1px solid rgba(245,201,93,0.24)" }}>
      {image ? (
        // The image itself has no clipping, rounded corners, or overlaid labels.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image.data} width={Math.max(1, Math.round(image.width * scale))} height={Math.max(1, Math.round(image.height * scale))} alt={logo ? "Organization logo" : "Original event flyer"} />
      ) : <div style={{ ...flex, color: purple, fontWeight: 700, fontSize: Math.min(width / 6, 60) }}>MG251</div>}
    </div>
  );
}

function Header({ event, brand, width, left, top, preview }: { event: CommunityEvent; brand: Artwork | null; width: number; left: number; top: number; preview: boolean }) {
  const status = getCommunityEventStatusLabel(event);
  const logoSize = preview ? 44 : 52;
  return (
    <div style={{ ...flex, position: "absolute", left, top, width, height: preview ? 48 : 58, alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ ...flex, alignItems: "center", gap: 15 }}>
        {brand && <div style={{ ...flex, width: logoSize, height: logoSize, borderRadius: 10, background: cream, padding: 2 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={brand.data} width={logoSize - 4} height={logoSize - 4} alt="MG251" style={{ objectFit: "contain" }} />
        </div>}
        <div style={{ ...flex, flexDirection: "column" }}>
          <div style={{ ...flex, fontSize: preview ? 20 : 24, fontWeight: 700, letterSpacing: 2, color: cream }}>MOBILE MARDI GRAS</div>
          <div style={{ ...flex, marginTop: 5, fontSize: preview ? 16 : 19, color: gold }}>{event.eventType || "Community event"}</div>
        </div>
      </div>
      {status && <div style={{ ...flex, padding: preview ? "8px 14px" : "10px 18px", border: `1px solid ${gold}`, borderRadius: 24, color: gold, fontSize: preview ? 19 : 23, fontWeight: 700 }}>{status}</div>}
    </div>
  );
}

function Footer({ qr, left, top, width, preview, story }: { qr: Artwork; left: number; top: number; width: number; preview: boolean; story: boolean }) {
  return (
    <div style={{ ...flex, position: "absolute", left, top, width, height: qr.height, alignItems: "center", justifyContent: "space-between", borderTop: "1px solid rgba(245,201,93,0.35)", paddingTop: preview ? 0 : 12 }}>
      <div style={{ ...flex, flexDirection: "column", paddingRight: 20 }}>
        <div style={{ ...flex, fontSize: preview ? 34 : story ? 47 : 42, fontWeight: 700, letterSpacing: -1, color: gold }}>MG251.xyz</div>
        <div style={{ ...flex, marginTop: preview ? 6 : 10, fontSize: preview ? 18 : 23, color: goldSoft }}>Event details &amp; ticket information</div>
        <div style={{ ...flex, marginTop: 6, fontSize: preview ? 16 : 20, color: goldSoft }}>Scan to open this event</div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr.data} width={qr.width} height={qr.height} alt="QR code for this event on MG251" style={{ flexShrink: 0 }} />
    </div>
  );
}

function EventCard({ event, format, brand, artwork, kind, qr }: { event: CommunityEvent; format: CardFormat; brand: Artwork | null; artwork: Artwork | null; kind: ArtworkKind; qr: Artwork }) {
  const { width, height } = EVENT_CARD_SIZES[format];
  const preview = format === "preview";
  const story = format === "story";
  const square = format === "square";
  const left = preview ? 42 : story ? 72 : 56;
  const top = story ? 205 : preview ? 30 : 42;
  const innerWidth = width - left * 2;
  const bodyTop = top + (preview ? 72 : 90);
  const footerTop = height - (story ? 220 : 54) - qr.height;
  const bodyHeight = footerTop - bodyTop - 28;
  const isFlyer = kind === "flyer";
  const ratio = artwork ? artwork.width / artwork.height : 1;
  // Tall flyers retain much more usable space beside the text on a square or
  // portrait canvas. Wider artwork stacks above the details; Stories always stack.
  const split = preview || (isFlyer && !story && ratio < 0.9);
  const artWidth = preview ? (isFlyer && ratio > 1.2 ? 440 : 350) : square ? 430 : 490;
  const splitGap = preview ? 32 : 30;

  if (preview) {
    const rightLeft = left + artWidth + splitGap;
    const rightWidth = innerWidth - artWidth - splitGap;
    const detailHeight = footerTop - bodyTop - 18;
    return (
      <CardFrame width={width} height={height}>
        <Header event={event} brand={brand} width={innerWidth} left={left} top={top} preview />
        <div style={{ ...flex, position: "absolute", top: bodyTop, left, width: artWidth, height: height - bodyTop - 42, alignItems: "center", justifyContent: "center" }}>
          <ContainedArtwork image={artwork} width={isFlyer ? artWidth : Math.min(artWidth, 300)} height={isFlyer ? height - bodyTop - 42 : 300} logo={!isFlyer} />
        </div>
        <div style={{ ...flex, position: "absolute", left: rightLeft, top: bodyTop, width: rightWidth, height: detailHeight }}>
          <EventDetails event={event} width={rightWidth} height={detailHeight} format={format} centered={false} />
        </div>
        <Footer qr={qr} left={rightLeft} top={footerTop} width={rightWidth} preview story={false} />
      </CardFrame>
    );
  }

  const stackedArtHeight = isFlyer
    ? Math.min(story ? 770 : square ? 390 : 580, Math.round(bodyHeight * (story ? 0.61 : 0.56)))
    : story ? 325 : square ? 235 : 290;
  const stackedGap = story ? 30 : 24;
  const detailsHeight = split ? bodyHeight : bodyHeight - stackedArtHeight - stackedGap;
  return (
    <CardFrame width={width} height={height}>
      <Header event={event} brand={brand} width={innerWidth} left={left} top={top} preview={false} />
      <div style={{ ...flex, position: "absolute", left, top: bodyTop, width: innerWidth, height: bodyHeight, flexDirection: split ? "row" : "column", alignItems: "center", justifyContent: "center", gap: split ? splitGap : stackedGap }}>
        <ContainedArtwork image={artwork} width={split ? artWidth : isFlyer ? innerWidth : stackedArtHeight} height={split ? bodyHeight : stackedArtHeight} logo={!isFlyer} />
        <EventDetails event={event} width={split ? innerWidth - artWidth - splitGap : innerWidth} height={detailsHeight} format={format} centered={!split} />
      </div>
      <Footer qr={qr} left={left} top={footerTop} width={innerWidth} preview={false} story={story} />
    </CardFrame>
  );
}

function estimatedTextWidth(text: string, size: number) {
  let units = 0;
  for (const letter of Array.from(text)) {
    units += /\s/u.test(letter) ? 0.32 : /[ilI.,:;'’!|]/u.test(letter) ? 0.3
      : /[MW@%&]/u.test(letter) ? 0.96 : /[A-Z]/u.test(letter) ? 0.72 : 0.61;
  }
  return units * size;
}

function wrapText(text: string, width: number, size: number) {
  const words = text.trim().split(/\s+/u);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line && estimatedTextWidth(`${line} ${word}`, size) > width) {
      lines.push(line);
      line = "";
    }
    if (estimatedTextWidth(word, size) > width) {
      for (const letter of Array.from(word)) {
        if (line && estimatedTextWidth(line + letter, size) > width) { lines.push(line); line = ""; }
        line += letter;
      }
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

function priceLine(event: CommunityEvent) {
  const cost = event.cost?.trim();
  if (!cost) return null;
  if (cost.length > 94 || /pending|not announced|contact organizer|current pricing|scheduled|go on sale/i.test(cost)) {
    return "Ticket details on MG251";
  }
  return cost;
}

type TextBlock = { text: string; size: number; color: string; weight: number; gap: number; lines?: string[] };

function EventDetails({ event, width, height, format, centered }: { event: CommunityEvent; width: number; height: number; format: CardFormat; centered: boolean }) {
  const preview = format === "preview";
  const story = format === "story";
  const venue = event.locationLabel || event.venueName || event.cityStateZip;
  const price = priceLine(event);
  const titleSize = preview ? 44 : story ? 62 : centered ? 56 : format === "feed" ? 55 : 50;
  const bodySize = preview ? 27 : story ? 33 : 30;
  const inputs: TextBlock[] = [
    { text: event.title, size: titleSize, color: cream, weight: 700, gap: 0 },
    { text: `Hosted by ${event.organization}`, size: preview ? 22 : 25, color: goldSoft, weight: 400, gap: preview ? 10 : 14 },
    { text: formatCommunityEventShareDate(event), size: bodySize, color: gold, weight: 700, gap: preview ? 16 : 20 },
    ...(venue ? [{ text: venue, size: bodySize - 1, color: cream, weight: 400, gap: preview ? 12 : 16 }] : []),
    ...(price ? [{ text: price, size: preview ? 22 : story ? 28 : 25, color: goldSoft, weight: 400, gap: preview ? 10 : 14 }] : [])
  ];
  let blocks: TextBlock[] = [];
  for (let scale = 1; scale >= 0.45; scale -= 0.025) {
    blocks = inputs.map((block) => ({ ...block, size: Math.round(block.size * scale), gap: Math.round(block.gap * scale), lines: wrapText(block.text, width - 10, Math.round(block.size * scale)) }));
    const total = blocks.reduce((sum, block) => sum + block.gap + block.lines!.length * block.size * 1.2, 0);
    if (total <= height) break;
  }
  return (
    <div style={{ ...flex, width, height, flexShrink: 0, flexDirection: "column", justifyContent: "center", alignItems: centered ? "center" : "flex-start", textAlign: centered ? "center" : "left" }}>
      {blocks.map((block, index) => (
        <div key={index} style={{ ...flex, width: "100%", flexDirection: "column", alignItems: centered ? "center" : "flex-start", marginTop: block.gap, fontSize: block.size, fontWeight: block.weight, lineHeight: 1.2, color: block.color }}>
          {block.lines!.map((line, lineIndex) => <div key={lineIndex} style={{ ...flex, whiteSpace: "pre", maxWidth: "100%" }}>{line}</div>)}
        </div>
      ))}
    </div>
  );
}
