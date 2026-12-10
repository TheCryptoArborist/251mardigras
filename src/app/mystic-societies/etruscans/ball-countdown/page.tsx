import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FantasyIslandTimer } from "@/components/FantasyIslandTimer";
import {
  COUNTDOWN_CARD_SIZES,
  ETRUSCANS_BALL_COUNTDOWN,
  FANTASY_ISLAND_COUNTDOWN,
  buildCountdownCardUrl,
  formatCountdownRemaining,
  isValidCountdownSnapshotTimestamp,
  parseCountdownSnapshot
} from "@/lib/countdown-share";
import { absoluteUrl, createPageMetadata } from "@/lib/seo";

const ball = FANTASY_ISLAND_COUNTDOWN;
type PageProps = { searchParams: Promise<{ at?: string | string[] }> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { at } = await searchParams;
  const now = Date.now();
  const value = typeof at === "string" ? at : undefined;
  const shared = isValidCountdownSnapshotTimestamp(value, now);
  const snapshot = parseCountdownSnapshot(value, now, ball.event);
  const title = "Fantasy Island Ball Countdown | The Etruscans";
  const socialTitle = shared && !snapshot.expired ? `${formatCountdownRemaining(snapshot)} until Fantasy Island` : title;
  const description = `Count down to Fantasy Island, the 76th Etruscans Mystic Society Ball, on ${ball.event.fullDateLabel}.${shared ? ` Countdown as of ${snapshot.dateLabel}.` : ""}`;
  const image = absoluteUrl(buildCountdownCardUrl(snapshot, "preview"));
  const metadata = createPageMetadata({ title, description, path: ball.path, image, imageAlt: socialTitle });
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      title: socialTitle,
      url: absoluteUrl(shared ? `${ball.path}?at=${snapshot.at}` : ball.path),
      images: [{ url: image, ...COUNTDOWN_CARD_SIZES.preview, type: "image/png", alt: socialTitle }]
    },
    twitter: { ...metadata.twitter, title: socialTitle }
  };
}

export default function FantasyIslandCountdownPage() {
  return (
    <section className="relative isolate overflow-hidden bg-[#073739] text-[#fff6df]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_90%_8%,#1e7777_0%,transparent_53%),radial-gradient(ellipse_at_15%_90%,#145d61_0%,transparent_49%),linear-gradient(142deg,#062b2e,#073f43_55%,#0a3338)]" />
      <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 w-full text-[#7abbb2] opacity-25 lg:h-64" viewBox="0 0 1440 280" preserveAspectRatio="none" fill="none">
        <path d="M-10 211C209 129 371 298 667 194S1222 62 1451 184M-10 235C209 153 371 322 667 218S1222 86 1451 208M-10 260C209 178 371 347 667 243S1222 111 1451 233" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <div className="mx-auto max-w-6xl px-5 pb-11 pt-5 sm:px-8 sm:pb-16 sm:pt-7">
        <Link href={ETRUSCANS_BALL_COUNTDOWN.path} className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-[#c7e7de] transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#fadd90]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> The Etruscans
        </Link>
        <div className="mt-5 grid items-center gap-9 sm:mt-8 lg:grid-cols-[minmax(0,1.48fr)_minmax(0,1fr)] lg:gap-16">
          <div className="min-w-0">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <Image src={ball.logoPath} alt={ball.logoAlt} width={64} height={64} unoptimized className="h-[54px] w-[54px] shrink-0 rounded-full border border-[#fadd90] bg-[#fff6df] p-1.5 shadow-lg sm:h-16 sm:w-16" />
              <div className="min-w-0">
                <p className="text-[0.66rem] font-bold uppercase tracking-[0.22em] text-[#fadd90] sm:text-xs">The Etruscans Mystic Society</p>
                <p className="mt-1 text-sm font-semibold text-[#c7e7de]">76th Annual Ball</p>
              </div>
            </div>
            <h1 className="mt-5 font-serif text-[clamp(2.75rem,7.7vw,6.15rem)] font-normal leading-[0.98] tracking-[-0.055em] text-[#fff6df] sm:mt-7">
              Fantasy <span className="italic text-[#fadd90]">Island</span>
            </h1>
            <p className="mt-4 text-[0.95rem] font-semibold text-[#e7f5ee] sm:text-lg">
              <time dateTime={ball.targetDateTime}>{ball.event.weekdayDateLabel} <span className="whitespace-nowrap">· {ball.event.timeLabel}</span></time>
            </p>
            <FantasyIslandTimer initialNow={Date.now()} />
          </div>
          <figure className="mx-auto w-full max-w-[24rem] rounded-[1.65rem] border border-[#fadd90]/60 bg-[#fadd90]/10 p-2.5 shadow-[0_24px_65px_-26px_#021c1f] sm:p-3">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[1.2rem] bg-[#164c4d]">
              <Image src={ball.artwork} alt={ball.artworkAlt} fill priority unoptimized sizes="(min-width: 1024px) 360px, (min-width: 420px) 360px, 90vw" className="object-cover object-center" />
            </div>
            <figcaption className="px-2 pb-1 pt-3 text-center text-[0.65rem] font-bold uppercase tracking-[0.22em] text-[#fadd90]">Fantasy Island · 2027 Ball Medallion</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
