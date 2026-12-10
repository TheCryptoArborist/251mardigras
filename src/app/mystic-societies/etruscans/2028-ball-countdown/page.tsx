import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Etruscans2028Countdowns } from "@/components/Etruscans2028Countdowns";
import { COUNTDOWN_CARD_SIZES, ETRUSCANS_2028_COUNTDOWNS, ETRUSCANS_BALL_COUNTDOWN, buildCountdownCardUrl, formatCountdownRemaining, isValidCountdownSnapshotTimestamp, parseCountdownSnapshot } from "@/lib/countdown-share";
import { ETRUSCANS_2028_PATH } from "@/lib/etruscans-2028";
import { absoluteUrl, createPageMetadata } from "@/lib/seo";
import styles from "./countdown.module.css";

type PageProps = { searchParams: Promise<{ at?: string | string[]; milestone?: string | string[] }> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { at, milestone } = await searchParams;
  const selection = ETRUSCANS_2028_COUNTDOWNS.find((item) => item.id === milestone);
  const event = (selection ?? ETRUSCANS_2028_COUNTDOWNS[0]).event;
  const now = Date.now();
  const value = typeof at === "string" ? at : undefined;
  const shared = selection !== undefined && isValidCountdownSnapshotTimestamp(value, now);
  const snapshot = parseCountdownSnapshot(shared ? value : undefined, now, event);
  const title = "77th Etruscans Ball Countdown | 2028";
  const socialTitle = selection ? (shared && !snapshot.expired
    ? `${formatCountdownRemaining(snapshot)} until the ${event.name}`
    : event.name) : title;
  const description = selection
    ? `${event.name} • ${event.fullDateLabel}.${shared ? ` Countdown as of ${snapshot.dateLabel}.` : ""} See the live countdown on MG251.xyz.`
    : "Count down to the 77th Etruscans Mystic Society Ball on January 29, 2028 and the theme reveal on April 8, 2027. Both countdowns are in Central Time.";
  const image = absoluteUrl(buildCountdownCardUrl(snapshot, "preview"));
  const metadata = createPageMetadata({ title, description, path: ETRUSCANS_2028_PATH, image, imageAlt: socialTitle });
  const socialParams = new URLSearchParams();
  if (selection) socialParams.set("milestone", selection.id);
  if (shared) socialParams.set("at", String(snapshot.at));
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      title: socialTitle,
      url: absoluteUrl(`${ETRUSCANS_2028_PATH}${socialParams.size ? `?${socialParams}` : ""}`),
      images: [{ url: image, ...COUNTDOWN_CARD_SIZES.preview, type: "image/png", alt: socialTitle }]
    },
    twitter: { ...metadata.twitter, title: socialTitle }
  };
}

export default function Etruscans2028BallCountdownPage() {
  return (
    <section className={`${styles.page} relative isolate overflow-hidden bg-gradient-to-br from-parade-purpleDeep via-parade-purpleDark to-parade-purple text-white`}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 -z-10 h-96 w-96 rounded-full bg-parade-gold/15 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 -z-10 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-4 sm:px-8 sm:pb-20 sm:pt-6">
        <Link href={ETRUSCANS_BALL_COUNTDOWN.path} className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-purple-100 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-parade-goldBright">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> The Etruscans
        </Link>
        <div className="mx-auto mb-7 mt-4 max-w-3xl text-center sm:mb-10 sm:mt-6">
          <Image src={ETRUSCANS_BALL_COUNTDOWN.logoPath} alt={ETRUSCANS_BALL_COUNTDOWN.logoAlt} width={72} height={72} priority unoptimized className="mx-auto h-14 w-14 rounded-full border border-parade-goldBright bg-parade-cream p-1.5 shadow-lg sm:h-[72px] sm:w-[72px] sm:p-2" />
          <p className="mt-4 text-[0.65rem] font-black uppercase tracking-[0.22em] text-parade-goldBright sm:text-xs">The Etruscans Mystic Society</p>
          <h1 className="mt-2 font-serif text-[clamp(2.35rem,7vw,4.6rem)] font-normal leading-none tracking-tight text-white">2028 Ball Countdown</h1>
        </div>
        <Etruscans2028Countdowns />
      </div>
    </section>
  );
}
