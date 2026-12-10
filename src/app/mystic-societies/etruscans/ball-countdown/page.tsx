import { ArrowLeft, CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FantasyIslandTimer } from "@/components/FantasyIslandTimer";
import { FantasyIslandScenery } from "@/components/FantasyIslandScenery";
import styles from "@/components/fantasy-island.module.css";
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
    <section className={styles.scene}>
      <FantasyIslandScenery className={styles.scenery} />
      <div className={styles.wrap}>
        <Link href={ETRUSCANS_BALL_COUNTDOWN.path} className={styles.back}>
          <ArrowLeft className="h-[15px] w-[15px]" aria-hidden="true" /> The Etruscans
        </Link>
        <div className={styles.content}>
          <div className={styles.intro}>
            <div className={styles.society}>
              <Image src={ball.logoPath} alt={ball.logoAlt} width={58} height={58} unoptimized className={styles.societyLogo} />
              <div>
                <p className={styles.eyebrow}>The Etruscans Mystic Society</p>
                <p className={styles.annual}>76th Annual Ball</p>
              </div>
            </div>
            <h1 className={styles.title}>Fantasy <em>Island</em></h1>
            <p className={styles.date}>
              <CalendarDays aria-hidden="true" />
              <time dateTime={ball.targetDateTime}>{ball.event.weekdayDateLabel} <b>· {ball.event.timeLabel}</b></time>
            </p>
          </div>
          <figure className={styles.logo}>
            <Image src={ball.artwork} alt={ball.artworkAlt} width={880} height={880} sizes="(max-width: 680px) 59vw, 440px" priority unoptimized />
          </figure>
          <FantasyIslandTimer initialNow={Date.now()} />
        </div>
      </div>
    </section>
  );
}
