import type { ParadeDay } from "@/components/ScheduleRouteViewer";
import { PARADE_SHARE_BANNER_PATH } from "@/lib/brand";

export const SOCIAL_CARD_WIDTH = 1080;
export const SOCIAL_CARD_HEIGHT = 1350;
const MARGIN = 46;
const CONTENT_WIDTH = SOCIAL_CARD_WIDTH - MARGIN * 2;
const BODY_TOP = 324;
const BODY_BOTTOM = 1210;
const DAY_HEIGHT = 52;
const ROW_HEIGHT = 88;
const MAX_PAGE_HEIGHT = BODY_BOTTOM - BODY_TOP;
const MAX_DAY_PARADES = Math.floor((MAX_PAGE_HEIGHT - DAY_HEIGHT) / ROW_HEIGHT) * 2;
const GOLD = "#ffd45a";
const PALE_GOLD = "#fff2b5";
const FONT = "system-ui, sans-serif";
const rangeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC", month: "long", day: "numeric", year: "numeric",
});

export type SocialCardDay = ParadeDay & { continued?: boolean };
export type SocialCardPage = { days: SocialCardDay[]; dateRange: string };

function dayHeight(day: SocialCardDay) {
  return DAY_HEIGHT + Math.ceil(day.parades.length / 2) * ROW_HEIGHT;
}

/** Paginate by whole dates; only an exceptionally busy date can require continuation. */
export function paginateScheduleCards(days: ParadeDay[]): SocialCardPage[] {
  const groups: SocialCardDay[] = days.flatMap((day) => {
    const parts: SocialCardDay[] = [];
    for (let i = 0; i < day.parades.length; i += MAX_DAY_PARADES) {
      parts.push({ ...day, parades: day.parades.slice(i, i + MAX_DAY_PARADES), continued: i > 0 });
    }
    return parts;
  });
  const pages: SocialCardDay[][] = [];
  let current: SocialCardDay[] = [];
  let height = 0;
  for (const day of groups) {
    const nextHeight = dayHeight(day);
    if (current.length && height + nextHeight > MAX_PAGE_HEIGHT) {
      pages.push(current);
      current = [];
      height = 0;
    }
    current.push(day);
    height += nextHeight;
  }
  if (current.length) pages.push(current);
  return pages.map((pageDays) => {
    const start = new Date(`${pageDays[0].date}T00:00:00Z`);
    const end = new Date(`${pageDays[pageDays.length - 1].date}T00:00:00Z`);
    return { days: pageDays, dateRange: start.getTime() === end.getTime() ? rangeFormat.format(start) : rangeFormat.formatRange(start, end) };
  });
}

function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, size: number, weight: number) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const measured = ctx.measureText(text).width;
  if (measured > width) ctx.font = `${weight} ${Math.max(18, Math.floor(size * width / measured))}px ${FONT}`;
  ctx.fillText(text, x, y, width);
}

function wrapName(ctx: CanvasRenderingContext2D, name: string, width: number) {
  const words = name.split(/\s+/);
  for (let size = 31; size >= 22; size -= 1) {
    ctx.font = `750 ${size}px ${FONT}`;
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (current && ctx.measureText(next).width > width) {
        lines.push(current);
        current = word;
      } else current = next;
    }
    if (current) lines.push(current);
    if (lines.length <= 2 && lines.every((line) => ctx.measureText(line).width <= width)) return { lines, size };
  }
  return { lines: [name], size: 22 };
}

export async function renderSocialScheduleCards(
  pages: SocialCardPage[], graphicTitle: string, regional: boolean,
): Promise<Blob[]> {
  const banner = new window.Image();
  banner.src = PARADE_SHARE_BANNER_PATH;
  const hasBanner = await banner.decode().then(() => true, () => false);
  const blobs: Blob[] = [];

  for (let index = 0; index < pages.length; index += 1) {
    const page = pages[index];
    const canvas = document.createElement("canvas");
    canvas.width = SOCIAL_CARD_WIDTH;
    canvas.height = SOCIAL_CARD_HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable");
    const background = ctx.createLinearGradient(0, 0, SOCIAL_CARD_WIDTH, SOCIAL_CARD_HEIGHT);
    background.addColorStop(0, "#4a0b70");
    background.addColorStop(1, "#210637");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, SOCIAL_CARD_WIDTH, SOCIAL_CARD_HEIGHT);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, SOCIAL_CARD_WIDTH - 44, SOCIAL_CARD_HEIGHT - 44);
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    if (hasBanner) {
      const scale = Math.min(580 / banner.naturalWidth, 176 / banner.naturalHeight);
      const width = banner.naturalWidth * scale;
      const height = banner.naturalHeight * scale;
      ctx.drawImage(banner, (SOCIAL_CARD_WIDTH - width) / 2, 36 + (176 - height) / 2, width, height);
    } else {
      ctx.fillStyle = GOLD;
      fitText(ctx, "MG251.xyz · Mobile, Alabama", SOCIAL_CARD_WIDTH / 2, 144, CONTENT_WIDTH, 48, 900);
    }
    ctx.fillStyle = GOLD;
    ctx.textAlign = "right";
    fitText(ctx, `Card ${index + 1} of ${pages.length}`, SOCIAL_CARD_WIDTH - MARGIN, 70, 260, 29, 800);
    ctx.textAlign = "center";
    ctx.fillStyle = PALE_GOLD;
    fitText(ctx, graphicTitle, SOCIAL_CARD_WIDTH / 2, 250, CONTENT_WIDTH, 44, 900);
    ctx.fillStyle = GOLD;
    fitText(ctx, page.dateRange, SOCIAL_CARD_WIDTH / 2, 295, CONTENT_WIDTH, 34, 800);
    ctx.textAlign = "left";

    const gutter = 22;
    const columnWidth = (CONTENT_WIDTH - gutter) / 2;
    let y = BODY_TOP;
    for (const day of page.days) {
      ctx.fillStyle = "#63228a";
      ctx.fillRect(MARGIN, y + 3, CONTENT_WIDTH, DAY_HEIGHT - 6);
      ctx.fillStyle = GOLD;
      const label = [day.label, day.specialLabel, day.continued ? "continued" : ""].filter(Boolean).join(" · ");
      fitText(ctx, label, MARGIN + 12, y + DAY_HEIGHT / 2, CONTENT_WIDTH - 24, 32, 850);
      y += DAY_HEIGHT;
      for (let i = 0; i < day.parades.length; i += 1) {
        const parade = day.parades[i];
        const lastOdd = i === day.parades.length - 1 && i % 2 === 0;
        const x = MARGIN + (i % 2) * (columnWidth + gutter);
        const rowY = y + Math.floor(i / 2) * ROW_HEIGHT;
        const width = (lastOdd ? CONTENT_WIDTH : columnWidth) - 20;
        const textX = x + 10;
        ctx.fillStyle = PALE_GOLD;
        const { lines, size } = wrapName(ctx, parade.name, width);
        if (lines.length === 1) {
          fitText(ctx, lines[0], textX, rowY + 27, width, size, 750);
        } else {
          fitText(ctx, lines[0], textX, rowY + 16, width, size, 750);
          fitText(ctx, lines[1], textX, rowY + 45, width, size, 750);
        }
        ctx.fillStyle = GOLD;
        fitText(ctx, `${parade.time} · ${regional ? (parade.location ?? parade.route) : parade.route}`, textX, rowY + 71, width, 27, 700);
      }
      y += Math.ceil(day.parades.length / 2) * ROW_HEIGHT;
    }
    ctx.strokeStyle = "#aa79bb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(MARGIN, 1220);
    ctx.lineTo(SOCIAL_CARD_WIDTH - MARGIN, 1220);
    ctx.stroke();
    ctx.fillStyle = PALE_GOLD;
    fitText(ctx, "All times Central · Schedule subject to change", MARGIN, 1250, CONTENT_WIDTH, 25, 600);
    ctx.fillStyle = GOLD;
    fitText(ctx, "mg251.xyz/schedule", MARGIN, 1293, 680, 36, 850);
    ctx.textAlign = "right";
    fitText(ctx, `Card ${index + 1} of ${pages.length}`, SOCIAL_CARD_WIDTH - MARGIN, 1293, 280, 30, 800);
    blobs.push(await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG export failed")), "image/png");
    }));
  }
  return blobs;
}

/** Store PNGs without recompression in a standard ZIP for desktop downloads. */
export async function zipScheduleCards(files: File[]): Promise<Blob> {
  const crcTable = Array.from({ length: 256 }, (_, i) => {
    let crc = i;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    return crc >>> 0;
  });
  const encoder = new TextEncoder();
  const local: BlobPart[] = [];
  const central: BlobPart[] = [];
  let offset = 0;
  let centralSize = 0;
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const name = encoder.encode(file.name);
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff];
    crc = (crc ^ 0xffffffff) >>> 0;
    const header = new ArrayBuffer(30);
    const h = new DataView(header);
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x800, true);
    h.setUint16(12, 0x21, true);
    h.setUint32(14, crc, true);
    h.setUint32(18, bytes.length, true);
    h.setUint32(22, bytes.length, true);
    h.setUint16(26, name.length, true);
    const directory = new ArrayBuffer(46);
    const d = new DataView(directory);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    d.setUint16(6, 20, true);
    d.setUint16(8, 0x800, true);
    d.setUint16(14, 0x21, true);
    d.setUint32(16, crc, true);
    d.setUint32(20, bytes.length, true);
    d.setUint32(24, bytes.length, true);
    d.setUint16(28, name.length, true);
    d.setUint32(42, offset, true);
    local.push(header, name, bytes);
    central.push(directory, name);
    offset += 30 + name.length + bytes.length;
    centralSize += 46 + name.length;
  }
  const end = new ArrayBuffer(22);
  const e = new DataView(end);
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.length, true);
  e.setUint16(10, files.length, true);
  e.setUint32(12, centralSize, true);
  e.setUint32(16, offset, true);
  return new Blob([...local, ...central, end], { type: "application/zip" });
}
