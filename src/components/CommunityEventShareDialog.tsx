"use client";

import Image from "next/image";
import { Check, ChevronDown, Copy, Download, ExternalLink, ImageIcon, Link2, LoaderCircle, Palette, RefreshCw, Share2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { SocialBrandIcon } from "@/components/SocialBrandIcon";
import type { CommunityEvent } from "@/lib/community-events";
import type { SocialPlatform } from "@/lib/social-links";
import {
  EVENT_CARD_SIZES,
  EVENT_PLATFORM_PRESETS,
  EVENT_SHARE_PLATFORMS,
  buildCommunityEventCaption,
  buildCommunityEventCardUrl,
  buildCommunityEventShareUrl,
  formatCommunityEventShareDate,
  getCommunityEventCardFilename,
  getDefaultCommunityEventCardStyle,
  getCommunityEventShareTitle,
  type CardFormat,
  type EventCardStyle,
  type SharePlatform
} from "@/lib/community-event-share";

type PreparedCard = {
  file: File;
  url: string;
  key: string;
  canShare: boolean;
  artwork: "flyer" | "organization" | "brand";
  flyerUnavailable: boolean;
};
type EventDraft = { caption: string; originalCaption: string };
const focusStyle = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-parade-goldBright";
const formatLabels: Record<CardFormat, string> = { preview: "Link preview · 1200 × 630", feed: "Portrait · 1080 × 1350", story: "Story · 1080 × 1920", square: "Square · 1080 × 1080" };
const socialLabels: Record<Exclude<SharePlatform, "other">, SocialPlatform> = { facebook: "Facebook", instagram: "Instagram", x: "X", tiktok: "TikTok", youtube: "YouTube" };

function makeDraft(event: CommunityEvent, platform: SharePlatform): EventDraft {
  const caption = buildCommunityEventCaption(event, platform);
  return { caption, originalCaption: caption };
}

function writeClipboard(text: string): Promise<boolean> {
  try {
    return navigator.clipboard?.writeText(text).then(() => true, () => false) ?? Promise.resolve(false);
  } catch {
    return Promise.resolve(false);
  }
}

export function CommunityEventShareDialog({ event, onClose }: { event: CommunityEvent; onClose: () => void }) {
  const id = useId();
  const headingId = `${id}-heading`;
  const descriptionId = `${id}-description`;
  const cardHeadingId = `${id}-card-heading`;
  const formatId = `${id}-format`;
  const captionId = `${id}-caption`;
  const linkId = `${id}-link`;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const captionRef = useRef<HTMLTextAreaElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const actionVersion = useRef(0);
  const shareAttempt = useRef(0);
  const [platform, setPlatform] = useState<SharePlatform>("facebook");
  const [format, setFormat] = useState<CardFormat>(EVENT_PLATFORM_PRESETS.facebook.defaultFormat);
  const [style, setStyle] = useState<EventCardStyle>(() => getDefaultCommunityEventCardStyle(event));
  const [drafts, setDrafts] = useState(() => Object.fromEntries(EVENT_SHARE_PLATFORMS.map((value) => [value, makeDraft(event, value)])) as Record<SharePlatform, EventDraft>);
  const [preparedCard, setPreparedCard] = useState<PreparedCard | null>(null);
  const [failedCardKey, setFailedCardKey] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [sharingCard, setSharingCard] = useState(false);
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState<"caption" | "link" | null>(null);
  const draft = drafts[platform];
  const { caption } = draft;
  const edited = caption !== draft.originalCaption;
  const preset = EVENT_PLATFORM_PRESETS[platform];
  const size = EVENT_CARD_SIZES[format];
  const cardUrl = buildCommunityEventCardUrl(event, format, false, style);
  const cardKey = cardUrl;
  const card = preparedCard?.key === cardKey ? preparedCard : null;
  const cardError = failedCardKey === cardKey;
  const canShareCard = Boolean(card?.canShare);
  const hasArtwork = Boolean(event.flyerUrl || event.eventArtworkUrl);
  const shareUrl = buildCommunityEventShareUrl(event, platform);
  const dateLabel = formatCommunityEventShareDate(event);
  const venue = event.locationLabel || event.venueName;
  const cardAlt = `${event.title}. Hosted by ${event.organization}. ${dateLabel}.${venue ? ` ${venue}.` : ""} MG251.xyz.`;
  const facebookLinkShare = platform === "facebook" && format === "preview";
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u: shareUrl })}`;
  const xUrl = `https://x.com/intent/tweet?${new URLSearchParams({ text: caption })}`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>("[data-dialog-initial-focus]")?.focus({ preventScroll: true });
    return () => {
      actionVersion.current += 1;
      shareAttempt.current += 1;
      if (dialog.open) dialog.close();
      document.body.style.overflow = originalOverflow;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    let active = true;
    const timeout = window.setTimeout(() => controller.abort(), 20_000);
    setPreparedCard(null);
    setFailedCardKey(null);

    async function prepareCard() {
      try {
        const response = await fetch(cardUrl, { signal: controller.signal });
        if (!response.ok) throw new Error("Card unavailable");
        if (response.headers.get("X-Community-Event-Id") !== event.id) throw new Error("The card doesn’t match the selected event.");
        if (response.headers.get("X-Community-Event-Format") !== format) throw new Error("The card doesn’t match the selected layout.");
        if (response.headers.get("X-Community-Event-Style") !== style) throw new Error("The card doesn’t match the selected design.");
        const artwork = response.headers.get("X-Community-Event-Artwork");
        if (artwork !== "flyer" && artwork !== "organization" && artwork !== "brand") throw new Error("Card artwork is unavailable.");
        const blob = await response.blob();
        if (!blob.type.startsWith("image/png") || !blob.size) throw new Error("Invalid card");
        if (!active) return;
        const file = new File([blob], getCommunityEventCardFilename(event, format, style), { type: "image/png" });
        objectUrl = URL.createObjectURL(blob);
        let canShare = false;
        try {
          canShare = typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
        } catch {
          canShare = false;
        }
        setPreparedCard({ file, url: objectUrl, key: cardKey, canShare, artwork, flyerUnavailable: response.headers.get("X-Community-Event-Flyer") === "unavailable" });
      } catch {
        if (active) setFailedCardKey(cardKey);
      } finally {
        window.clearTimeout(timeout);
      }
    }

    void prepareCard();
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timeout);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [event, format, style, cardUrl, cardKey, retry]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 3000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  function choosePlatform(value: SharePlatform) {
    if (value === platform) return;
    actionVersion.current += 1;
    setPlatform(value);
    setFormat(EVENT_PLATFORM_PRESETS[value].defaultFormat);
    setCopied(null);
    setStatus("");
  }

  function chooseFormat(value: CardFormat) {
    if (value === format) return;
    actionVersion.current += 1;
    setFormat(value);
    setCopied(null);
    setStatus("");
  }

  function chooseStyle(value: EventCardStyle) {
    if (value === style) return;
    actionVersion.current += 1;
    setStyle(value);
    setCopied(null);
    setStatus("");
  }

  function resetPost() {
    actionVersion.current += 1;
    setDrafts((values) => ({ ...values, [platform]: makeDraft(event, platform) }));
    setCopied(null);
    setStatus(`${preset.label} post reset.`);
  }

  async function copyText(kind: "caption" | "link") {
    const version = actionVersion.current;
    const success = await writeClipboard(kind === "caption" ? caption : shareUrl);
    if (version !== actionVersion.current) return;
    if (success) {
      setCopied(kind);
      setStatus(kind === "link"
        ? platform === "instagram" ? "Story link copied. Add it with Instagram’s Link sticker." : "Event link copied."
        : `${preset.label} caption copied. Paste it before publishing.`);
    } else {
      const field = kind === "caption" ? captionRef.current : linkRef.current;
      field?.closest("details")?.setAttribute("open", "");
      field?.focus();
      field?.select();
      setCopied(null);
      setStatus(`Automatic copy is unavailable. The ${kind === "caption" ? "caption" : "link"} is selected so you can copy it yourself.`);
    }
  }

  async function shareCard() {
    if (!card || typeof navigator.share !== "function" || sharingCard) return;
    const version = actionVersion.current;
    const attempt = ++shareAttempt.current;
    setSharingCard(true);
    // Keep the native share call in this click so the browser retains user activation.
    const copyPromise = writeClipboard(caption);
    try {
      await navigator.share({ files: [card.file], title: getCommunityEventShareTitle(event) });
      const didCopy = await copyPromise;
      if (version !== actionVersion.current) return;
      if (didCopy) setCopied("caption");
      setStatus(didCopy
        ? "Image sent to your device’s share menu. Your caption is copied—paste it in the app before publishing."
        : "Image sent to your device’s share menu. Use Copy caption here to paste the text separately.");
    } catch (error) {
      const didCopy = await copyPromise;
      if (version !== actionVersion.current) return;
      if (didCopy) setCopied("caption");
      if (error instanceof DOMException && error.name === "AbortError") {
        setStatus(didCopy ? "Sharing canceled. Your caption is copied and the image is still ready." : "Sharing canceled. Your image and caption are still ready.");
      } else {
        setStatus("Your device couldn’t share the image. Use Save image and Copy caption below.");
      }
    } finally {
      if (attempt === shareAttempt.current) setSharingCard(false);
    }
  }

  async function shareEventLink() {
    if (sharingCard) return;
    if (typeof navigator.share !== "function") {
      await copyText("link");
      return;
    }
    const version = actionVersion.current;
    const attempt = ++shareAttempt.current;
    setSharingCard(true);
    try {
      // Invoke immediately during the user's click, before any awaited work.
      await navigator.share({ title: getCommunityEventShareTitle(event), url: shareUrl });
      if (version === actionVersion.current) setStatus("Event link sent to your device’s share menu.");
    } catch (error) {
      if (version !== actionVersion.current) return;
      setStatus(error instanceof DOMException && error.name === "AbortError"
        ? "Sharing canceled. Your image and event link are still ready."
        : "Your device couldn’t share this event. Use Copy event link or Save image below.");
    } finally {
      if (attempt === shareAttempt.current) setSharingCard(false);
    }
  }

  const primaryStyle = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-parade-goldBright px-4 py-2.5 text-sm font-black text-parade-purpleDark hover:bg-parade-goldSoft disabled:opacity-50 ${focusStyle}`;
  const secondaryStyle = `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-white/25 px-3 py-2 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-50 ${focusStyle}`;
  const linkControl = (
    <>
      <label htmlFor={linkId} className="flex items-center gap-1.5 text-sm font-bold text-purple-100"><Link2 className="h-3.5 w-3.5" aria-hidden="true" /> {platform === "instagram" ? "Story sticker URL" : "Event link"}</label>
      <div className="mt-1.5 flex gap-2">
        <input ref={linkRef} id={linkId} type="text" value={shareUrl} readOnly onFocus={(inputEvent) => inputEvent.currentTarget.select()} className="min-h-11 min-w-0 flex-1 rounded-lg border border-white/25 bg-black/20 px-3 text-base text-purple-100 focus:outline focus:outline-2 focus:outline-parade-goldBright sm:text-sm" />
        <button type="button" onClick={() => void copyText("link")} aria-label={platform === "instagram" ? "Copy Story link" : "Copy event link"} className={secondaryStyle}>{copied === "link" ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}</button>
      </div>
    </>
  );

  return (
    <dialog ref={dialogRef} aria-labelledby={headingId} aria-describedby={descriptionId}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none items-center justify-center overflow-hidden border-0 bg-black/75 p-2 text-white backdrop-blur-sm backdrop:bg-transparent open:flex sm:p-5"
      onCancel={(dialogEvent) => { dialogEvent.preventDefault(); onClose(); }}
      onClick={(dialogEvent) => { if (dialogEvent.target === dialogEvent.currentTarget) onClose(); }}>
      <div className="flex max-h-[calc(100dvh-1rem)] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-parade-gold/40 bg-parade-purpleDeep text-white shadow-card sm:max-h-[calc(100dvh-2.5rem)]">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-white/15 bg-gradient-to-r from-parade-purpleDeep to-parade-purple px-4 py-4 sm:px-6">
          <div>
            <h2 id={headingId} className="text-xl font-black leading-tight sm:text-2xl">Share this event</h2>
            <p id={descriptionId} className="mt-1.5 text-sm leading-5 text-purple-100">Choose a design and image size, then share or save.</p>
          </div>
          <button type="button" onClick={onClose} data-dialog-initial-focus aria-label="Close event sharing" className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 bg-white/10 hover:bg-white/20 ${focusStyle}`}><X className="h-5 w-5" aria-hidden="true" /></button>
        </header>

        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-5 pt-4 sm:p-6">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label="Choose a sharing platform">
            {EVENT_SHARE_PLATFORMS.map((value) => (
              <button key={value} type="button" aria-pressed={platform === value} onClick={() => choosePlatform(value)} className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-sm font-black transition ${focusStyle} ${platform === value ? "border-parade-goldBright bg-parade-goldBright text-parade-purpleDark" : "border-white/25 bg-white/5 text-white hover:bg-white/10"}`}>
                <span className="hidden shrink-0 min-[380px]:inline-flex">{value === "other" ? <Share2 className="h-4 w-4" aria-hidden="true" /> : <SocialBrandIcon platform={socialLabels[value]} />}</span>
                {value === "other" ? "Other" : EVENT_PLATFORM_PRESETS[value].label}
              </button>
            ))}
          </div>

          <div className="my-4 rounded-xl border border-parade-gold/25 bg-white/5 px-3 py-2.5">
            <p className="break-words text-sm font-black text-parade-goldBright">{event.title}</p>
            <p className="mt-1 break-words text-sm leading-5 text-purple-100">Hosted by {event.organization}</p>
            <p className="mt-1 text-sm leading-5 text-purple-100">{dateLabel}{venue ? ` • ${venue}` : ""}</p>
          </div>

          <div className="grid gap-5 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            <section aria-labelledby={cardHeadingId} className="min-w-0">
              <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
                <h3 id={cardHeadingId} className="text-sm font-black text-parade-goldBright">Your {platform === "other" ? "share" : preset.label} card</h3>
                {card ? <a href={card.url} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center gap-1.5 rounded px-1 text-sm font-bold text-purple-100 hover:text-white ${focusStyle}`}>View full size <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></a> : null}
              </div>
              {hasArtwork ? (
                <div className="mt-1 grid grid-cols-2 gap-2" role="group" aria-label="Card design">
                  {(["flyer", "classic"] as const).map((value) => (
                    <button key={value} type="button" aria-pressed={style === value} onClick={() => chooseStyle(value)} className={`flex min-h-14 items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-bold ${focusStyle} ${style === value ? "border-parade-goldBright bg-parade-goldBright text-parade-purpleDark" : "border-white/25 bg-white/5 text-white hover:bg-white/10"}`}>
                      {value === "flyer" ? <ImageIcon className="h-5 w-5 shrink-0" aria-hidden="true" /> : <Palette className="h-5 w-5 shrink-0" aria-hidden="true" />}
                      {value === "flyer" ? event.flyerUrl ? "Flyer" : "Event artwork" : "Classic"}
                      {style === value ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
                    </button>
                  ))}
                </div>
              ) : <p className="rounded-xl border border-parade-gold/25 bg-white/5 px-3 py-3 text-sm leading-5 text-purple-100">Classic card with {card ? card.artwork === "organization" ? "the organizer’s logo" : "MG251 branding" : "a purple-and-gold design"}.</p>}
              <div className="mt-3">
                <label htmlFor={formatId} className="text-sm font-bold text-purple-100">Image size</label>
                <div className="relative mt-1.5">
                  <select id={formatId} aria-label="Card layout" value={format} onChange={(selectEvent) => chooseFormat(selectEvent.target.value as CardFormat)} className={`min-h-11 w-full appearance-none rounded-lg border border-white/25 bg-parade-purpleDark py-2 pl-3 pr-10 text-sm font-semibold text-white ${focusStyle}`}>
                    {preset.formats.map((value) => <option key={value} value={value}>{formatLabels[value]}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-100" aria-hidden="true" />
                </div>
              </div>
              <div className="mt-3 flex h-72 items-center justify-center rounded-2xl border border-white/10 bg-black/20 p-2 sm:h-96 md:p-3" aria-busy={!card && !cardError}>
                {card ? <Image key={card.key} src={card.url} width={size.width} height={size.height} unoptimized alt={cardAlt} className="h-full w-full rounded-lg object-contain" onError={() => { setFailedCardKey(card.key); setPreparedCard((value) => value?.key === card.key ? null : value); }} />
                  : cardError ? (
                    <div className="max-w-xs px-2 text-center">
                      <p className="text-sm leading-6 text-purple-100">The card couldn’t load. Your post and event link are still ready.</p>
                      <button type="button" onClick={() => setRetry((value) => value + 1)} className={`mt-2 min-h-11 rounded-full border border-parade-gold/50 px-5 text-sm font-bold ${focusStyle}`}>Try card again</button>
                    </div>
                  ) : <p className="flex items-center gap-2 text-sm text-purple-100" role="status"><LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Preparing your {preset.label} card…</p>}
              </div>
              <p className="mt-2 text-center text-sm leading-5 text-purple-200">{size.width} × {size.height} PNG</p>
              <p className="mt-2 text-sm leading-5 text-purple-100" role="status">
                {card?.flyerUnavailable
                  ? `The flyer couldn’t load. Your Classic card uses ${card.artwork === "organization" ? "the organizer’s logo" : "MG251 branding"}. You can still save and share it.`
                  : card?.artwork === "flyer" ? "The complete original artwork is included, with event details and a link QR code."
                    : card?.artwork === "organization" ? "The organizer’s logo, event details, and a link QR code are included."
                      : card?.artwork === "brand" ? "MG251 branding, event details, and a link QR code are included."
                        : style === "flyer" ? "Your original artwork keeps its full proportions." : "A clean purple-and-gold design with event details."}
              </p>
            </section>

            <section aria-label="Event post" className="min-w-0">
              <div className="flex min-h-11 items-center justify-between gap-3">
                <label htmlFor={captionId} className="min-w-0 text-sm font-black text-parade-goldBright">Your {platform === "other" ? "ready-to-share" : preset.label} caption</label>
                <button type="button" onClick={resetPost} disabled={!edited} className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded px-1 text-sm font-bold text-parade-goldBright hover:underline disabled:opacity-40 disabled:hover:no-underline ${focusStyle}`}><RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Reset</button>
              </div>
              <p className="mt-1 text-sm leading-5 text-purple-200">{edited ? "Your edited caption is saved for this platform." : "Ready to use. Edit it if you’d like."}</p>
              <textarea ref={captionRef} id={captionId} aria-label={`${preset.label} post`} value={caption} onChange={(inputEvent) => {
                const value = inputEvent.target.value;
                actionVersion.current += 1;
                setDrafts((values) => ({ ...values, [platform]: { ...values[platform], caption: value } }));
                setCopied(null);
                setStatus("");
              }} rows={8} className="mt-2 block w-full resize-y rounded-xl border border-white/25 bg-white p-3 text-base leading-6 text-parade-ink outline-none focus:border-parade-goldBright focus:ring-2 focus:ring-parade-goldBright sm:text-sm" />
              <p className="mt-3 text-sm leading-5 text-purple-100">
                {facebookLinkShare ? "Facebook opens with this event’s link preview. Paste the copied caption before publishing."
                  : platform === "x" ? "X opens with your caption and event link. To attach your selected image, save it and add it in X."
                    : platform === "youtube" ? "Upload the saved image in a YouTube post and paste your caption."
                      : platform === "tiktok" ? "Use the saved image in a TikTok photo post and paste your caption."
                        : canShareCard ? `Choose ${platform === "other" ? "an app" : preset.label} in your device’s share menu, then paste your caption.`
                          : `Save the image, upload it ${platform === "other" ? "in your chosen app" : `to ${preset.label}`}, and paste your caption. Share event sends or copies the event link.`}
                {(facebookLinkShare || platform === "x") && style === "classic" && hasArtwork ? " Links use this event’s default artwork. Save the image to post your Classic design." : ""}
                {platform === "instagram" && format === "story" ? " Add the separate Story link below with Instagram’s Link sticker." : ""}
              </p>
              {preset.includeLinkInCaption ? <div className="mt-3">{linkControl}</div> : (
                <details key={`${platform}-${format}`} open={platform === "instagram" && format === "story"} className="mt-3 rounded-lg border border-white/15 px-3">
                  <summary className={`cursor-pointer py-3 text-sm font-bold text-purple-100 ${focusStyle}`}>{platform === "instagram" ? "Optional Instagram Story link" : "Optional link for messages"}</summary>
                  <div className="pb-3">
                    <p className="mb-2 text-sm leading-5 text-purple-200">{platform === "instagram" ? "Use this in a Story Link sticker. It stays separate from your caption." : "Copy this separately for a message or another place that supports links."}</p>
                    {linkControl}
                  </div>
                </details>
              )}
            </section>
          </div>
        </div>

        <footer className="shrink-0 border-t border-white/15 bg-parade-purpleDeep px-4 py-3 sm:px-6">
          <p role="status" aria-live="polite" aria-atomic="true" className={`text-sm font-semibold leading-5 text-parade-goldBright ${status ? "mb-2" : "sr-only"}`}>{status}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {facebookLinkShare ? <a href={facebookUrl} target="_blank" rel="noopener noreferrer" onClick={() => void copyText("caption")} className={primaryStyle}><SocialBrandIcon platform="Facebook" /> Share on Facebook</a>
              : platform === "x" ? <a href={xUrl} target="_blank" rel="noopener noreferrer" className={primaryStyle}><SocialBrandIcon platform="X" /> Open X with caption</a>
                : <button type="button" onClick={() => void (canShareCard ? shareCard() : shareEventLink())} disabled={sharingCard} className={primaryStyle}><Share2 className="h-4 w-4 shrink-0" aria-hidden="true" /> {sharingCard ? "Opening…" : canShareCard ? "Share image" : "Share event"}</button>}
            {card ? <a href={card.url} download={card.file.name} onClick={() => setStatus("Image download requested. Upload the saved PNG and paste your caption to share it.")} className={secondaryStyle}><Download className="h-4 w-4 shrink-0" aria-hidden="true" /> Save image</a> : <button type="button" disabled className={secondaryStyle}><Download className="h-4 w-4 shrink-0" aria-hidden="true" /> Save image</button>}
            <button type="button" onClick={() => void copyText("caption")} className={secondaryStyle}>{copied === "caption" ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />}{copied === "caption" ? "Caption copied" : "Copy caption"}</button>
            <button type="button" onClick={() => void copyText("link")} className={secondaryStyle}>{copied === "link" ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Link2 className="h-4 w-4 shrink-0" aria-hidden="true" />}{copied === "link" ? "Link copied" : "Copy event link"}</button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
