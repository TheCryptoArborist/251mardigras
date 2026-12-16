"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { createCountdownSnapshot, type CountdownEvent, type CountdownSnapshot, type TimeRemaining } from "@/lib/countdown-share";
import { getHomepageTodayParades, NEXT_MARDI_GRAS_DAY, selectHomepageCountdown } from "@/lib/homepage-parade-countdown";
import { paradeRoutePdf } from "@/lib/parade-day-discovery";
import { ParadePlanningLinks } from "./ParadePlanningLinks";

const CountdownShareDialog = dynamic(() => import("@/components/CountdownShareDialog").then((module) => module.CountdownShareDialog), { ssr: false });

export function HomepageParadeCountdown({ events, initialNow, mardiGrasDay }: { events: CountdownEvent[]; initialNow: number; mardiGrasDay: string }) {
  // Server and first client render use the same instant; subsequent ticks use
  // the clock, rather than decrementing, so background tabs catch up correctly.
  const [now, setNow] = useState(initialNow);
  const [share, setShare] = useState<CountdownSnapshot | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const interval = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pageshow", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pageshow", tick);
    };
  }, []);

  const state = selectHomepageCountdown(events, now);
  const upcoming = state.kind === "parades" ? state.events : [];
  const featured = upcoming[0];
  const today = getHomepageTodayParades(events, now);
  const heading = state.kind === "parades" ? (upcoming.length > 1 ? "Countdown to the next parades" : "Countdown to the next parade")
    : state.kind === "next-mardi-gras" ? NEXT_MARDI_GRAS_DAY.label
    : state.kind === "awaiting-time" ? "Upcoming parades" : "Parade-day guide";
  const sharedRoute = featured && upcoming.every((event) => event.route === featured.route) ? featured.route : undefined;
  const routeInfo = featured && upcoming.length === 1 && sharedRoute && !paradeRoutePdf(sharedRoute) ? `/schedule/${featured.paradeId}#${featured.paradeId}` : undefined;

  function shareParade(event: CountdownEvent) {
    const timestamp = Date.now();
    const latest = selectHomepageCountdown(events, timestamp);
    // Do not open a share dialog for a stale parade if the tap coincides with
    // the rollover. An already open dialog remains a deliberately frozen draft.
    if (latest.kind !== "parades" || !latest.events.some((entry) => entry.paradeId === event.paradeId)) {
      setNow(timestamp);
      return;
    }
    setShare(createCountdownSnapshot(timestamp, event));
  }

  return (
    <section id="mardi-gras-countdown" aria-labelledby="homepage-countdown-heading" className="mt-4 min-w-0 scroll-mt-28 rounded-2xl border border-parade-gold/50 bg-parade-purpleDeep/70 p-3 shadow-civic sm:p-4">
      <h2 id="homepage-countdown-heading" className="text-xs font-black uppercase tracking-widest text-parade-goldBright sm:text-sm">{heading}</h2>
      {state.kind === "parades" ? (
        <>
          <div className="mt-1 space-y-1" aria-live="polite" aria-atomic="true">
            {upcoming.map((event) => (
              <div key={event.paradeId} className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <Link href={`/schedule/${event.paradeId}`} className="inline-flex min-h-11 max-w-full items-center gap-1.5 break-words text-lg font-black leading-tight hover:underline sm:text-xl">
                    <span className="min-w-0">{event.name}</span><ArrowRight className="h-4 w-4 shrink-0 text-parade-goldBright" aria-hidden="true" />
                  </Link>
                  <p className="text-xs font-semibold leading-5 text-purple-100 sm:text-sm">{event.shortDateLabel} • {event.timeLabel}{event.route ? ` • ${event.route}` : ""}</p>
                </div>
                <button type="button" onClick={() => shareParade(event)} aria-label={`Share ${event.name} countdown`} aria-haspopup="dialog" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-parade-gold/50 bg-white/10 px-3 text-xs font-black text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-parade-goldBright"><Share2 className="h-3.5 w-3.5" aria-hidden="true" /> Share</button>
              </div>
            ))}
          </div>
          <CountdownValues remaining={state.remaining} />
          <p className="mt-2 text-xs leading-5 text-purple-100"><span className="font-bold text-parade-goldBright">Mardi Gras Day:</span> {mardiGrasDay}</p>
        </>
      ) : state.kind === "next-mardi-gras" ? (
        <>
          <p className="mt-2 text-base font-black text-white">{NEXT_MARDI_GRAS_DAY.dateLabel}</p>
          <CountdownValues remaining={state.remaining} />
          <p className="mt-2 text-xs leading-5 text-purple-100">Countdown to the start of Mardi Gras Day in Mobile. The 2028 parade schedule is not yet listed.</p>
        </>
      ) : state.kind === "awaiting-time" ? (
        <p className="mt-2 text-sm text-purple-100">A start time is not listed for every remaining parade. <Link className="font-bold underline" href="/schedule">Check the current schedule.</Link></p>
      ) : <p className="mt-2 text-sm text-purple-100">Check the latest <Link className="font-bold underline" href="/schedule">parade schedule</Link> for upcoming dates and times.</p>}
      {today.length > 0 ? (
        <Link href={`/schedule#${today[0].date}`} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-black text-parade-goldBright underline underline-offset-4">Today&apos;s full parade lineup ({today.length}) <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /></Link>
      ) : null}
      <div className="mt-3 border-t border-parade-gold/25 pt-3"><ParadePlanningLinks compact route={sharedRoute} routeInfo={routeInfo} /></div>
      {share ? <CountdownShareDialog key={`${share.event.paradeId}-${share.at}`} snapshot={share} onClose={() => setShare(null)} /> : null}
    </section>
  );
}

function CountdownValues({ remaining }: { remaining: TimeRemaining }) {
  const units = [["Days", remaining.days], ["Hours", remaining.hours], ["Minutes", remaining.minutes], ["Seconds", remaining.seconds]] as const;
  return (
    <div className="mt-2 grid grid-cols-4 gap-1.5" role="timer" aria-label={`${remaining.days} days, ${remaining.hours} hours, ${remaining.minutes} minutes, ${remaining.seconds} seconds remaining`} aria-live="off">
      {units.map(([label, value]) => (
        <div key={label} aria-hidden="true" className="min-w-0 rounded-xl border border-parade-gold/25 bg-parade-purpleDeep/65 px-0.5 py-2 text-center">
          <p className="text-2xl font-black leading-none tracking-tight tabular-nums text-parade-goldBright sm:text-3xl">{String(value).padStart(2, "0")}</p>
          <p className="mt-1 text-[0.6rem] font-black uppercase tracking-wide text-purple-100">{label}</p>
        </div>
      ))}
    </div>
  );
}
