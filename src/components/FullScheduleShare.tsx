"use client";

import { Download, Facebook, Image as ImageIcon, Instagram, Link2, Mail, MessageCircle, Send, Share2, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { PARADE_SHARE_BANNER_PATH } from "@/lib/brand";
import type { ParadeSchedule } from "@/components/ScheduleRouteViewer";

import { paginateScheduleCards, renderSocialScheduleCards, SOCIAL_CARD_WIDTH, SOCIAL_CARD_HEIGHT, zipScheduleCards } from "@/lib/schedule-social-cards";
import { MG251_YOUTUBE_HANDLE } from "@/lib/social-links";
import { CITY_PARADE_GRAPHIC_TITLE, mobileScheduleDate, scheduleShareSelection, type ScheduleScope } from "@/lib/schedule-share";

const IMAGE_WIDTH = 1080;
const MARGIN = 46;
const MAX_IMAGE_EDGE = 4096;
const DAY_HEIGHT = 55;
const ROW_HEIGHT = 60;
const FOOTER_HEIGHT = 158;
const GOLD = "#ffd45a";
const PALE_GOLD = "#fff2b5";
const FONT = "system-ui, sans-serif";

type ScheduleLayout = "two-columns" | "single-column";
type ScheduleFormat = "social-cards" | "full-length";

function dayHeight(day: ParadeSchedule["days"][number]) {
  return DAY_HEIGHT + day.parades.length * ROW_HEIGHT;
}

async function renderSchedule(
  schedule: ParadeSchedule,
  scheduleUrl: string,
  layout: ScheduleLayout,
  selection: ReturnType<typeof scheduleShareSelection>,
  regional: boolean,
  graphicTitle: string,
) {
  const banner = new window.Image();
  banner.src = PARADE_SHARE_BANNER_PATH;
  const hasBanner = await banner.decode().then(() => true, () => false);
  const contentWidth = IMAGE_WIDTH - MARGIN * 2;
  const bannerHeight = hasBanner ? contentWidth * banner.naturalHeight / banner.naturalWidth : 85;
  const titleY = 40 + bannerHeight + 45;
  const headerHeight = titleY + 100;
  const { days, displayDateRange, isRemaining } = selection;
  const totalDayHeight = days.reduce((total, day) => total + dayHeight(day), 0);
  const compact = layout === "two-columns" && days.length > 1;
  let split = days.length;
  if (compact) {
    let leftHeight = 0;
    let bestDifference = Infinity;
    for (let index = 1; index < days.length; index += 1) {
      leftHeight += dayHeight(days[index - 1]);
      const difference = Math.abs(totalDayHeight - 2 * leftHeight);
      if (difference < bestDifference) {
        bestDifference = difference;
        split = index;
      }
    }
  }
  const columns = compact ? [days.slice(0, split), days.slice(split)] : [days];
  const gutter = 26;
  const columnWidth = compact ? (contentWidth - gutter) / 2 : contentWidth;
  const bodyHeight = Math.max(...columns.map((column) => column.reduce((total, day) => total + dayHeight(day), 0)));
  const height = headerHeight + bodyHeight + FOOTER_HEIGHT;
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, MAX_IMAGE_EDGE / height);
  canvas.width = Math.round(IMAGE_WIDTH * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  ctx.scale(canvas.width / IMAGE_WIDTH, canvas.height / height);

  const background = ctx.createLinearGradient(0, 0, IMAGE_WIDTH, height);
  background.addColorStop(0, "#4a0b70");
  background.addColorStop(1, "#210637");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, IMAGE_WIDTH, height);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, IMAGE_WIDTH - 44, height - 44);
  ctx.textBaseline = "middle";

  if (hasBanner) {
    ctx.drawImage(banner, MARGIN, 40, contentWidth, bannerHeight);
  } else {
    ctx.fillStyle = GOLD;
    ctx.font = `900 42px ${FONT}`;
    ctx.fillText("MG251.xyz  /  MOBILE, ALABAMA", MARGIN, 85);
  }
  ctx.fillStyle = PALE_GOLD;
  ctx.font = `900 52px ${FONT}`;
  const titleWidth = ctx.measureText(graphicTitle).width;
  if (titleWidth > contentWidth) {
    ctx.font = `900 ${Math.max(24, Math.floor(52 * contentWidth / titleWidth))}px ${FONT}`;
  }
  ctx.fillText(graphicTitle, MARGIN, titleY, contentWidth);
  ctx.font = `700 27px ${FONT}`;
  const range = `${displayDateRange}  ·  All times Central`;
  ctx.fillText(isRemaining ? `Remaining parades  ·  ${range}` : range, MARGIN, titleY + 52, contentWidth);

  columns.forEach((column, index) => {
    const x = MARGIN + index * (columnWidth + gutter);
    const rowX = x + 14;
    const rowWidth = columnWidth - 28;
    let y = headerHeight;
    for (const day of column) {
      ctx.fillStyle = "#63228a";
      ctx.fillRect(x, y + 4, columnWidth, DAY_HEIGHT - 8);
      ctx.fillStyle = GOLD;
      ctx.font = `800 ${compact ? 29 : 35}px ${FONT}`;
      const hasSubtitle = compact && Boolean(day.specialLabel);
      const label = !compact && day.specialLabel ? `${day.label}  ·  ${day.specialLabel}` : day.label;
      ctx.fillText(label, rowX, y + (hasSubtitle ? 19 : DAY_HEIGHT / 2), rowWidth);
      if (hasSubtitle && day.specialLabel) {
        ctx.font = `700 20px ${FONT}`;
        ctx.fillText(day.specialLabel, rowX, y + 40, rowWidth);
      }
      y += DAY_HEIGHT;

      for (const parade of day.parades) {
        ctx.fillStyle = PALE_GOLD;
        ctx.font = `750 ${compact ? 32 : 38}px ${FONT}`;
        ctx.fillText(parade.name, rowX, y + 17, rowWidth);
        ctx.fillStyle = GOLD;
        ctx.font = `700 ${compact ? 25 : 28}px ${FONT}`;
        ctx.fillText(`${parade.time}  ·  ${regional ? parade.location : parade.route}`, rowX, y + 44, rowWidth);
        y += ROW_HEIGHT;
      }
    }
  });

  const y = headerHeight + bodyHeight;
  ctx.fillStyle = PALE_GOLD;
  ctx.font = `600 23px ${FONT}`;
  ctx.fillText("Schedule subject to change. Check for updates and route maps at", MARGIN, y + 36);
  ctx.fillStyle = GOLD;
  ctx.font = `850 29px ${FONT}`;
  const url = new URL(scheduleUrl);
  ctx.fillText(url.host + url.pathname, MARGIN, y + 72);
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText(`${regional ? "Live coverage on YouTube" : "Watch parades live on YouTube"}  ·  ${MG251_YOUTUBE_HANDLE}`, MARGIN, y + 111, contentWidth);

  const png = new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG export failed")), "image/png");
  });
  return { png, width: canvas.width, height: canvas.height };
}

type ScheduleImage = { file: File; url: string; width: number; height: number; dateRange?: string };
type ScheduleImages = { images: ScheduleImage[]; canShare: boolean; zipUrl?: string; zipName?: string };
type Device = "ios" | "android" | "desktop";

const deviceInstructions: Record<Device, string> = {
  ios: "To save to Photos, open the image, press and hold it, then choose the option to save it.",
  android: "Tap Download image, or open the image and press and hold it to save it.",
  desktop: "Download the image to save or upload it. You can also open the image in a new tab.",
};

function getDevice(): Device {
  if (/iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(navigator.userAgent)) return "android";
  return "desktop";
}

function supportsFileShare(files: File[]) {
  try {
    return typeof navigator.share === "function" && navigator.canShare?.({ files }) === true;
  } catch {
    return false;
  }
}

export function FullScheduleShare({
  schedule, scheduleUrl, regional = false, selectionLabel,
}: { schedule: ParadeSchedule; scheduleUrl: string; regional?: boolean; selectionLabel?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const preview = useRef<HTMLDetailsElement>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [format, setFormat] = useState<ScheduleFormat>("social-cards");
  const [layout, setLayout] = useState<ScheduleLayout>("two-columns");
  const [scope, setScope] = useState<ScheduleScope>("upcoming");
  const [today, setToday] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: ScheduleImages; error?: string } | null>(null);
  const [sharing, setSharing] = useState(false);
  const [device, setDevice] = useState<Device>("desktop");
  const [nativeShare, setNativeShare] = useState(false);
  const [status, setStatus] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  const [messengerHelp, setMessengerHelp] = useState(false);
  const [instagramHelp, setInstagramHelp] = useState(false);

  const { seasonComplete, selectedScope, isRemaining } = scheduleShareSelection(schedule, today, scope);
  const imageDate = isRemaining ? today : "";
  const defaultTitle = schedule.shareGraphicTitle ?? CITY_PARADE_GRAPHIC_TITLE;
  const graphicTitle = customTitle.trim() || defaultTitle;
  const social = format === "social-cards";
  const imageKey = JSON.stringify([selectedScope, format, layout, imageDate, attempt, graphicTitle, scheduleUrl]);
  const data = result?.key === imageKey ? result.data : undefined;
  const image = !social ? data?.images[0] : undefined;
  const cards = social ? data?.images : undefined;
  const canShareImages = data?.canShare ?? false;
  const error = result?.key === imageKey ? result.error : undefined;
  const preparing = !data && !error;
  const imageStatus = error ?? (preparing ? (social ? "Preparing social cards…" : "Preparing schedule image…") : "");

  useEffect(() => {
    if (!isOpen) return;
    const refresh = () => setToday(mobileScheduleDate());
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const objectUrls: string[] = [];
    const createUrl = (blob: Blob) => { const url = URL.createObjectURL(blob); objectUrls.push(url); return url; };
    async function prepare() {
      try {
        const selection = scheduleShareSelection(schedule, imageDate, selectedScope);
        const label = selection.isRemaining ? `Remaining-Parades-${imageDate}` : "Parade-Schedule";
        const baseName = `MG251-${schedule.season}-${regional ? "Regional-" : ""}${label}`;
        if (social) {
          const pages = paginateScheduleCards(selection.days);
          if (!pages.length) throw new Error("No parades match this selection");
          const blobs = await renderSocialScheduleCards(pages, graphicTitle, regional);
          if (!active) return;
          const files = blobs.map((blob, i) => new File([blob],
            `${baseName}-Card-${String(i + 1).padStart(2, "0")}-of-${String(blobs.length).padStart(2, "0")}.png`, { type: "image/png" }));
          const zip = files.length > 1 ? await zipScheduleCards(files).catch(() => undefined) : undefined;
          if (!active) return;
          const images = files.map((file, i) => ({
            file, url: createUrl(file), width: SOCIAL_CARD_WIDTH, height: SOCIAL_CARD_HEIGHT, dateRange: pages[i].dateRange,
          }));
          setResult({ key: imageKey, data: {
            images, canShare: supportsFileShare(files), zipUrl: zip ? createUrl(zip) : undefined, zipName: `${baseName}-Social-Cards.zip`,
          } });
        } else {
          const { png, width, height } = await renderSchedule(schedule, scheduleUrl, layout, selection, regional, graphicTitle);
          const blob = await png;
          if (!active) return;
          const file = new File([blob], `${baseName}-${layout}.png`, { type: "image/png" });
          setResult({ key: imageKey, data: { images: [{ file, width, height, url: createUrl(blob) }], canShare: supportsFileShare([file]) } });
        }
      } catch {
        if (active) setResult({ key: imageKey, error: "The image couldn’t be prepared. You can still share the schedule link." });
      }
    }
    const timer = window.setTimeout(() => { void prepare(); }, graphicTitle === defaultTitle ? 0 : 200);
    return () => {
      active = false;
      window.clearTimeout(timer);
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [isOpen, defaultTitle, graphicTitle, imageDate, imageKey, layout, regional, schedule, scheduleUrl, selectedScope, social]);

  function open() {
    setToday(mobileScheduleDate());
    setIsOpen(true);
    setDevice(getDevice());
    setNativeShare(typeof navigator.share === "function" && navigator.canShare?.({ url: scheduleUrl }) !== false);
    setStatus("");
    setManualCopy(false);
    setMessengerHelp(false);
    setInstagramHelp(false);
    dialog.current?.showModal();
    heading.current?.focus({ preventScroll: true });
  }

  async function shareWithDevice() {
    if (sharing || (!canShareImages && !nativeShare)) return;
    setSharing(true);
    setStatus("");
    try {
      await navigator.share(canShareImages && data
        ? { files: data.images.map(({ file }) => file), title: schedule.title }
        : { url: scheduleUrl, title: schedule.title });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setStatus("Device sharing couldn’t open. Try Copy link or save the images below.");
      }
    } finally {
      setSharing(false);
    }
  }

  async function copyLink(forMessenger = false) {
    setMessengerHelp(forMessenger);
    setManualCopy(false);
    setStatus("");
    try {
      await navigator.clipboard.writeText(scheduleUrl);
      setStatus(forMessenger ? "Link copied. Open Messenger and paste it into your chat." : "Schedule link copied.");
    } catch {
      setManualCopy(true);
      setStatus(forMessenger ? "Copy the link below, then paste it into your Messenger chat." : "Copy the schedule link from the field below.");
    }
  }

  const title = encodeURIComponent(schedule.title);
  const url = encodeURIComponent(scheduleUrl);
  const message = encodeURIComponent(`${schedule.title}
${scheduleUrl}`);
  const destinations = [
    { name: "Facebook (link)", icon: Facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${url}` },
    { name: "X", mark: "𝕏", href: `https://twitter.com/intent/tweet?text=${title}&url=${url}` },
    { name: "WhatsApp", icon: MessageCircle, href: `https://wa.me/?text=${message}` },
    { name: "Telegram", icon: Send, href: `https://t.me/share/url?url=${url}&text=${title}` },
    { name: "Email", icon: Mail, href: `mailto:?subject=${title}&body=${message}` },
  ];

  const actionStyle = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-parade-goldBright px-4 py-2.5 text-sm font-black text-parade-purpleDark hover:bg-parade-goldSoft disabled:opacity-50";
  const tileStyle = "flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-parade-goldBright/35 bg-white/5 px-1 py-2 text-center text-sm font-semibold text-parade-goldSoft hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-parade-goldBright";
  const imageActionStyle = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/30 px-3 py-2 text-center text-sm font-semibold hover:bg-white/10 disabled:opacity-50";
  const nativeLabel = device === "desktop"
    ? (canShareImages ? (social ? "Share all cards" : "More options (image)") : "More options (link)")
    : (canShareImages ? (social ? "Share all cards with device" : "Share image with device") : "Share link with device");

  return (
    <>
      <button type="button" ref={trigger} className={actionStyle} aria-haspopup="dialog" onClick={open}>
        Share this schedule <Share2 className="h-4 w-4" aria-hidden="true" />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="full-schedule-share-title"
        onClose={() => {
          setIsOpen(false);
          setResult(null);
          trigger.current?.focus({ preventScroll: true });
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-xl overflow-hidden rounded-2xl border border-parade-goldBright bg-parade-purpleDeep p-0 text-white backdrop:bg-black/70"
      >
        <div className="flex max-h-[calc(100dvh-2rem-2px)] flex-col">
          <header className="flex items-start justify-between gap-3 border-b border-parade-goldBright/30 px-4 py-3 sm:px-5">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-parade-goldBright">MG251 · Mobile, Alabama</p>
              <h2 ref={heading} tabIndex={-1} id="full-schedule-share-title" className="text-xl font-black focus:outline-none">Share this schedule</h2>
              <p className="mt-0.5 text-sm text-parade-goldSoft">{selectionLabel ?? schedule.shareGraphicTitle ?? CITY_PARADE_GRAPHIC_TITLE}</p>
            </div>
            <button type="button" aria-label="Close schedule sharing" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-white/10" onClick={() => dialog.current?.close()}>
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </header>
          <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4 sm:px-5">
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <button type="button" className={actionStyle} onClick={() => void copyLink()}>
                  <Link2 className="h-4 w-4" aria-hidden="true" /> Copy link
                </button>
                {social ? (
                  canShareImages ? <button type="button" className={actionStyle} disabled={sharing} onClick={() => void shareWithDevice()}>
                    <Share2 className="h-4 w-4" aria-hidden="true" /> Share all cards
                  </button> : data?.zipUrl ? <a href={data.zipUrl} download={data.zipName} className={actionStyle}>
                    <Download className="h-4 w-4" aria-hidden="true" /> Download all cards (ZIP)
                  </a> : cards?.[0] ? <a href={cards[0].url} download={cards[0].file.name} className={actionStyle}>
                    <Download className="h-4 w-4" aria-hidden="true" /> Download card
                  </a> : <button type="button" disabled className={actionStyle}>Preparing cards…</button>
                ) : image ? (
                  <a href={image.url} download={image.file.name} className={actionStyle}>
                    <Download className="h-4 w-4" aria-hidden="true" /> Download image
                  </a>
                ) : (
                  <button type="button" disabled className={actionStyle}>
                    <Download className="h-4 w-4" aria-hidden="true" /> Download image
                  </button>
                )}
              </div>
              <p className="text-sm text-parade-goldSoft">The link opens this selection with the latest schedule. Image dates can be adjusted below.</p>
              <p role="status" className={status ? "text-sm text-parade-goldSoft" : "sr-only"}>{status}</p>
              {manualCopy && (
                <input aria-label="Schedule link to copy" className="w-full rounded border border-parade-goldBright/60 bg-black/25 p-2 text-base text-white" type="url" readOnly value={scheduleUrl} onFocus={(event) => event.currentTarget.select()} />
              )}
            </div>
            <section aria-label="Schedule image" className="space-y-3 rounded-xl border border-parade-goldBright/30 bg-black/15 p-3">
              <label className="flex flex-wrap items-center gap-2 text-sm font-bold">
                Image format
                <select value={format} disabled={sharing} className="min-h-11 max-w-full rounded-md border border-parade-goldBright/60 bg-parade-purpleDeep px-2 text-base text-white"
                  onChange={(event) => {
                    setResult(null);
                    setFormat(event.currentTarget.value as ScheduleFormat);
                  }}>
                  <option value="social-cards">Facebook / Instagram cards (recommended)</option>
                  <option value="full-length">Full-length schedule image</option>
                </select>
              </label>
              <p className="text-sm text-parade-goldSoft">{social
                ? "Save and post all 4:5 cards together on Facebook or Instagram to avoid one very tall schedule image."
                : "One complete schedule image. Facebook may crop tall images in its feed; tap the image to see the entire schedule."}</p>
              <label className="flex flex-wrap items-center gap-2 text-sm font-bold">
                Image dates
                <select
                  value={selectedScope}
                  disabled={sharing}
                  className="min-h-11 max-w-full rounded-md border border-parade-goldBright/60 bg-parade-purpleDeep px-2 text-base text-white"
                  onChange={(event) => {
                    const next = event.currentTarget.value as ScheduleScope;
                    if (next === selectedScope) return;
                    setResult(null);
                    setScope(next);
                  }}
                >
                  <option value="upcoming" disabled={seasonComplete}>Today and upcoming</option>
                  <option value="full">Full season</option>
                </select>
              </label>
              {seasonComplete
                ? <p className="text-sm text-parade-goldSoft">Parade season has ended. You can still save the full-season schedule.</p>
                : selectedScope === "upcoming" && <p className="text-sm text-parade-goldSoft">Past dates drop off at midnight Mobile time. Today’s parades stay on the image all day.</p>}
              {!social && <label className="flex flex-wrap items-center gap-2 text-sm font-bold">
                Image layout
                <select
                  value={layout}
                  disabled={preparing || sharing}
                  className="min-h-11 max-w-full rounded-md border border-parade-goldBright/60 bg-parade-purpleDeep px-2 text-base text-white"
                  onChange={(event) => {
                    const next = event.currentTarget.value as ScheduleLayout;
                    if (next === layout) return;
                    setResult(null);
                    setLayout(next);
                  }}
                >
                  <option value="two-columns">Two columns</option>
                  <option value="single-column">Single column (larger text)</option>
                </select>
              </label>}
              <div className="flex flex-wrap gap-2">
                {image && (
                  <a href={image.url} target="_blank" rel="noopener" className={imageActionStyle}>
                    <ImageIcon className="h-4 w-4" aria-hidden="true" /> Open image
                  </a>
                )}
                {regional && (
                  <a href={`/schedule/opengraph-image${new URL(scheduleUrl).search}`} download={`MG251-${schedule.season}-Regional-Overview.png`} className={imageActionStyle}>
                    <Download className="h-4 w-4" aria-hidden="true" /> Download overview card
                  </a>
                )}
                {!data && !preparing && (
                  <button type="button" className={imageActionStyle} onClick={() => setAttempt((value) => value + 1)}>Retry image</button>
                )}
              </div>
              {image && <p className="text-sm text-parade-goldSoft">{deviceInstructions[device]}</p>}
              {cards && <p className="text-sm text-parade-goldSoft">
                Save {cards.length === 1 ? "the card" : `all ${cards.length} cards`}, then select {cards.length === 1 ? "it" : "them in order"} when creating your Facebook or Instagram photo post.
                {device === "ios" ? " Open each image and press and hold to save it to Photos." : ""}
              </p>}
              <p role="status" className={imageStatus ? "text-sm text-parade-goldSoft" : "sr-only"}>{imageStatus}</p>
              <label className="block space-y-1 text-sm">
                <span className="block font-bold">Custom image title <span className="font-normal text-parade-goldSoft">(optional)</span></span>
                <input
                  type="text"
                  maxLength={60}
                  placeholder={defaultTitle}
                  value={customTitle}
                  disabled={sharing}
                  aria-describedby="mg251-custom-image-title-help"
                  className="min-h-11 w-full rounded-md border border-parade-goldBright/50 bg-parade-purpleDeep px-2 text-base text-white placeholder:text-purple-100/70"
                  onChange={(event) => {
                    const next = event.currentTarget.value;
                    if ((next.trim() || defaultTitle) !== graphicTitle) setResult(null);
                    setCustomTitle(next);
                    if (preview.current) preview.current.open = true;
                  }}
                />
              </label>
              <p id="mg251-custom-image-title-help" className="text-sm text-parade-goldSoft">Up to 60 characters. Leave blank to use the default. Applies only to the schedule image, not the shared link or overview card.</p>
              {social ? (
                cards && <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-parade-goldSoft">{cards.length} {cards.length === 1 ? "card" : "cards"} · 1080 × 1350 each</p>
                    {data?.zipUrl && canShareImages && <a href={data.zipUrl} download={data.zipName} className={imageActionStyle}>Download ZIP</a>}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {cards.map((card, index) => (
                      <div key={card.file.name} className="min-w-0 rounded-lg border border-parade-goldBright/30 p-2">
                        <p className="text-sm font-bold text-parade-goldSoft">Card {index + 1} of {cards.length}</p>
                        <p className="mb-2 text-xs text-parade-goldSoft">{card.dateRange}</p>
                        <a href={card.url} target="_blank" rel="noopener" aria-label={`Open card ${index + 1}: ${card.dateRange}`}>
                          <Image src={card.url} alt={`${graphicTitle}, ${card.dateRange}, card ${index + 1} of ${cards.length}`}
                            width={card.width} height={card.height} unoptimized className="mx-auto h-auto w-full max-w-[270px] rounded object-contain" />
                        </a>
                        <div className="mt-2 flex flex-wrap gap-1">
                          <a href={card.url} download={card.file.name} className={imageActionStyle} aria-label={`Download card ${index + 1}`}>
                            <Download className="h-4 w-4" aria-hidden="true" /> Download
                          </a>
                          <a href={card.url} target="_blank" rel="noopener" className={imageActionStyle} aria-label={`Open card ${index + 1} image`}>Open</a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : <details ref={preview} className="rounded-md border border-white/20 p-2">
                <summary className="cursor-pointer text-sm font-bold text-parade-goldSoft">Preview schedule image</summary>
                {image ? (
                  <Image
                    src={image.url}
                    alt={`${graphicTitle} image preview${isRemaining ? ", showing remaining parade dates" : ""}. Start times and routes are listed on this page.`}
                    width={image.width}
                    height={image.height}
                    unoptimized
                    className="mx-auto mt-2 h-auto max-h-64 w-auto max-w-full rounded object-contain"
                  />
                ) : (
                  <p className="mt-2 text-sm text-parade-goldSoft">{error ? "Preview unavailable." : "Updating preview…"}</p>
                )}
              </details>}
            </section>
            <details className="rounded-xl border border-parade-goldBright/30 p-3" aria-label="Social sharing">
              <summary className="cursor-pointer text-sm font-bold text-parade-goldSoft">More sharing options</summary>
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {destinations.map(({ name, icon: Icon, mark, href }) => (
                  <a key={name} href={href} className={tileStyle} target={name === "Email" ? undefined : "_blank"} rel={name === "Email" ? undefined : "noopener noreferrer"}>
                    {Icon ? <Icon className="h-5 w-5" aria-hidden="true" /> : <span aria-hidden="true" className="text-lg leading-5">{mark}</span>}
                    {name}
                  </a>
                ))}
                <button type="button" className={tileStyle} onClick={() => void copyLink(true)}>
                  <MessageCircle className="h-5 w-5" aria-hidden="true" /> Messenger
                </button>
                <button type="button" className={tileStyle} aria-expanded={instagramHelp} aria-controls="full-schedule-instagram" onClick={() => setInstagramHelp(!instagramHelp)}>
                  <Instagram className="h-5 w-5" aria-hidden="true" /> Instagram
                </button>
              </div>
              <div className="mt-2 space-y-2 text-sm text-parade-goldSoft">
                {messengerHelp && (
                  <a href="https://www.facebook.com/messages/" target="_blank" rel="noopener noreferrer" className="inline-block font-semibold underline">Open Messenger</a>
                )}
                <div id="full-schedule-instagram" hidden={!instagramHelp} className="space-y-2">
                  <p>{social ? "Save all cards above, then select them in order in an Instagram multi-photo post."
                    : device === "ios"
                    ? "Save the image to Photos, then open Instagram and upload it. Instagram may crop the tall schedule to fit a post."
                    : "Download the image, then open Instagram and upload it. Instagram may crop the tall schedule to fit a post."}</p>
                  {image && (device === "ios"
                    ? <a href={image.url} target="_blank" rel="noopener" className="inline-block font-semibold underline">Open image to save for Instagram</a>
                    : <a href={image.url} download={image.file.name} className="inline-block font-semibold underline">Download for Instagram</a>)}
                </div>
                {(canShareImages || nativeShare) && (
                  <button type="button" className={imageActionStyle} onClick={() => void shareWithDevice()} disabled={sharing}>
                    <Share2 className="h-4 w-4" aria-hidden="true" /> {nativeLabel}
                  </button>
                )}
              </div>
            </details>
          </div>
        </div>
      </dialog>
    </>
  );
}
