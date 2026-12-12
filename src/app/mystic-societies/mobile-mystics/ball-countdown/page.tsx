import { ArrowLeft, CalendarDays, MapPin, Music2, Ticket } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  COUNTDOWN_CARD_SIZES,
  buildCountdownCardUrl,
  formatCountdownRemaining,
  isValidCountdownSnapshotTimestamp,
  parseCountdownSnapshot
} from "@/lib/countdown-share";
import { MOBILE_MYSTICS_BALL_COUNTDOWN as ball } from "@/lib/mobile-mystics";
import { absoluteUrl, createPageMetadata } from "@/lib/seo";
import { MobileMysticsTimer } from "./timer";
import styles from "./countdown.module.css";

const title = "Mobile Mystics 2027 Ball Countdown";
const eventPage = `/events/${ball.eventSlug}`;
type PageProps = { searchParams: Promise<{ at?: string | string[] }> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { at } = await searchParams;
  const now = Date.now();
  const value = typeof at === "string" ? at : undefined;
  const shared = isValidCountdownSnapshotTimestamp(value, now);
  const snapshot = parseCountdownSnapshot(value, now, ball.event);
  const socialTitle = shared && !snapshot.expired ? `${formatCountdownRemaining(snapshot)} until the Mobile Mystics Ball` : title;
  const description = `Count down to the Mobile Mystics 2027 Ball on ${ball.event.fullDateLabel} at the ${ball.venue}.${shared ? ` Countdown as of ${snapshot.dateLabel}.` : ""}`;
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

export default function MobileMysticsCountdownPage() {
  return (
    <section className={styles.scene}>
      <div className={styles.wrap}>
        <Link href={eventPage} className={styles.back}>
          <ArrowLeft aria-hidden="true" /> Back to ball details
        </Link>
        <div className={styles.hero}>
          <div className={styles.intro}>
            <p className={styles.eyebrow}>34th Annual Ball</p>
            <h1 className={styles.title}>Mobile Mystics <span>2027 Ball</span></h1>
            <div className={styles.details}>
              <p><CalendarDays aria-hidden="true" /><time dateTime={ball.targetDateTime}>{ball.event.weekdayDateLabel} <b>· {ball.event.timeLabel}</b></time></p>
              <p><MapPin aria-hidden="true" />{ball.venue}</p>
            </div>
            <p className={styles.doors}>Doors open at {ball.doorsTimeLabel} · Callouts at {ball.event.timeLabel}</p>
          </div>
          <MobileMysticsTimer initialNow={Date.now()} />
          <figure className={styles.poster}>
            <a href={ball.artwork} target="_blank" rel="noreferrer" aria-label="Open the full-size Mobile Mystics Ball flyer (opens in a new tab)">
              <Image src={ball.artwork} alt={ball.artworkAlt} {...ball.artworkSize} sizes="(max-width: 760px) 92vw, 400px" priority unoptimized />
            </a>
          </figure>
        </div>
        <div className={styles.info}>
          <section aria-labelledby="mystics-lineup">
            <h2 id="mystics-lineup"><Music2 aria-hidden="true" /> Entertainment</h2>
            <ul>{ball.performers.map((performer) => <li key={performer}>{performer}</li>)}</ul>
          </section>
          <section aria-labelledby="mystics-tickets">
            <h2 id="mystics-tickets"><Ticket aria-hidden="true" /> Tickets</h2>
            <p>For ticket information, contact a Mobile Mystics member or use the public contact email below.</p>
            <div><a href="mailto:mgmobilealabama@gmail.com">mgmobilealabama@gmail.com</a></div>
            <Link href={eventPage}>View ball and ticket details</Link>
          </section>
        </div>
      </div>
    </section>
  );
}
