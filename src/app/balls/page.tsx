import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { formatCommunityEventDate, getApprovedBalls } from "@/lib/community-events";
import { MOBILE_MYSTICS_BALL_COUNTDOWN } from "@/lib/mobile-mystics";
import BallDirectory from "./BallDirectory";
import societies from "@/data/ball-societies.json";
import { getBallDirectoryLogo, getPublishedBallLogo, type ParadeSocietyLogo } from "@/lib/parade-society-logos";

export const metadata: Metadata = {
  title: "2027 Mardi Gras Balls and Celebrations",
  description: "Browse Mobile-area 2027 Mardi Gras balls or submit your society’s dates and venue for MG251 review.",
  alternates: { canonical: "/balls" },
  openGraph: { images: ["/images/parade-share-banner.jpg"] }
};

export default function BallsPage() {
  const balls = getApprovedBalls(2027);
  const directoryLogos: Record<string, ParadeSocietyLogo> = {};
  for (const name of societies) {
    const logo = getBallDirectoryLogo(name);
    if (logo) directoryLogos[name] = logo;
  }

  return (
    <main className="bg-parade-cream">
      <header className="border-b-4 border-parade-gold bg-parade-purpleDeep text-white">
        <div className="mx-auto grid max-w-6xl gap-7 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:px-8 lg:py-16">
          <div>
            <p className="font-bold text-parade-goldBright">Mobile &amp; Baldwin Counties</p>
            <h1 className="mt-3 font-serif text-5xl font-bold leading-none sm:text-6xl">2027 Mardi Gras <span className="block text-parade-goldBright">Ball Schedule</span></h1>
            <p className="mt-5 max-w-md leading-relaxed text-purple-100">See published ball dates or help build the schedule by submitting your society’s details.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#ball-schedule" className="rounded-full bg-parade-gold px-5 py-3 font-bold text-parade-purpleDeep hover:bg-parade-goldBright">View ball schedule</a>
              <a href="#ball-directory" className="rounded-full border border-parade-gold/70 px-5 py-3 font-bold hover:bg-white/10">Submit ball details</a>
            </div>
          </div>
          <Image src="/images/parade-share-banner.jpg" alt="Mobile Mardi Gras artwork with costumed revelers and the Mobile skyline" width={1200} height={500} priority className="w-full rounded-xl border border-parade-gold/50 shadow-2xl" />
        </div>
      </header>
      <section id="ball-schedule" className="mx-auto max-w-6xl scroll-mt-28 px-4 pt-11 sm:px-6 lg:px-8">
        <h2 className="font-serif text-4xl font-bold text-parade-purpleDark">Published 2027 balls</h2>
        {balls.length === 0 && <p className="mt-3 text-parade-muted">Approved listings will appear here as societies confirm their plans.</p>}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {balls.map((ball) => {
            if (ball.ballVisibility === "date-only") {
              const date = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" })
                .format(new Date(ball.startDateTime.slice(0, 10) + "T12:00:00Z"));
              return (
                <article key={ball.id} className="rounded-2xl border border-parade-line bg-white p-5 shadow-card">
                  <h3 className="text-xl font-black text-parade-purpleDark">{ball.organization}</h3>
                  <p className="mt-3 flex items-center gap-2 text-sm"><CalendarDays className="h-4 w-4" aria-hidden="true" />{date}</p>
                </article>
              );
            }
            const logo = getPublishedBallLogo(ball);
            return (
              <article key={ball.id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-parade-line bg-white p-4 shadow-card sm:p-5" data-ball-card={ball.slug}>
                <div className="flex min-w-0 items-start gap-3">
                  {logo && (
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-parade-line bg-white p-1 sm:h-16 sm:w-16" data-society-logo="ball">
                      <Image src={logo.src} alt={`${logo.name} emblem`} width={56} height={56} sizes="(min-width: 640px) 56px, 48px" loading="lazy" className="h-full w-full object-contain" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-semibold text-parade-muted">{ball.organization}</p>
                    <h3 className="mt-1 break-words text-xl font-black leading-tight text-parade-purpleDark">{ball.title}</h3>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="flex items-start gap-2 text-sm"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{formatCommunityEventDate(ball)}</p>
                  {ball.venueName && <p className="flex items-start gap-2 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{ball.venueName}</p>}
                </div>
                {ball.ballVisibility === "schedule-only"
                  ? <p className="text-sm font-bold text-parade-purple">Invitation only</p>
                  : <>
                      {ball.eventArtworkUrl && (
                        <Link href={`/events/${ball.slug}#${ball.flyerUrl ? "event-flyer" : "event-artwork"}`} className="flex w-fit max-w-full items-center gap-3 rounded-lg text-sm font-bold text-parade-purple underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-parade-purple" data-ball-artwork>
                          <Image src={ball.eventArtworkUrl} alt="" width={56} height={56} sizes="56px" loading="lazy" className="h-14 w-14 shrink-0 rounded-lg border border-parade-line bg-parade-cream object-contain p-0.5" />
                          <span>{ball.flyerUrl ? "View ball flyer" : "View ball artwork"}</span>
                        </Link>
                      )}
                      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold text-parade-purple underline">
                        <Link className="inline-flex min-h-11 items-center" href={`/events/${ball.slug}`}>View ball details</Link>
                        {ball.slug === MOBILE_MYSTICS_BALL_COUNTDOWN.eventSlug && <Link className="inline-flex min-h-11 items-center" href={MOBILE_MYSTICS_BALL_COUNTDOWN.path}>View ball countdown</Link>}
                      </div>
                    </>}
              </article>
            );
          })}
        </div>
      </section>
      <BallDirectory logos={directoryLogos} />
    </main>
  );
}
