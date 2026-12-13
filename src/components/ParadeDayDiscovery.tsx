import Link from "next/link";
import { ArrowRight, Car, CloudSun, MapPinned, PlayCircle } from "lucide-react";
import { formatCommunityEventDate, type CommunityEvent } from "@/lib/community-events";
import { paradeRoutePdf, type selectParadeDay } from "@/lib/parade-day-discovery";

const action = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-parade-gold/45 bg-white/10 px-2.5 py-2 text-center text-sm font-bold leading-tight text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-parade-goldBright";

export function ParadePlanningLinks({ route, routeInfo, compact = false }: { route?: string; routeInfo?: string; compact?: boolean }) {
  const pdf = route ? paradeRoutePdf(route) : null;
  return (
    <nav aria-label="Parade-day shortcuts" className={`grid grid-cols-2 gap-2 ${compact ? "" : "sm:grid-cols-4"}`}>
      {pdf ? <a className={action} href={pdf}><MapPinned className="h-4 w-4 shrink-0" aria-hidden="true" /> {route} map</a>
        : <Link className={action} href={routeInfo ?? "/schedule#all-route-maps"}><MapPinned className="h-4 w-4 shrink-0" aria-hidden="true" /> {routeInfo ? "Route information" : "Route maps"}</Link>}
      <Link className={action} href="/parking-access"><Car className="h-4 w-4 shrink-0" aria-hidden="true" /> Parking &amp; access</Link>
      <Link className={action} href="/weather"><CloudSun className="h-4 w-4 shrink-0" aria-hidden="true" /> Weather</Link>
      <Link className={action} href="/watch"><PlayCircle className="h-4 w-4 shrink-0" aria-hidden="true" /> Watch coverage</Link>
    </nav>
  );
}

export function NextParadeDiscovery({ selection }: { selection: ReturnType<typeof selectParadeDay> }) {
  const featured = selection?.featured;
  return (
    <section aria-labelledby="parade-day-discovery-heading" className="rounded-2xl border border-parade-gold/50 bg-parade-purpleDeep/65 p-4 shadow-civic">
      <div className="mb-3">
        <h2 id="parade-day-discovery-heading" className="text-xs font-black uppercase tracking-widest text-parade-goldBright">
          {selection?.todayLineup ? "Today's parades" : featured ? "Next parade" : "Parade-day guide"}
        </h2>
        {featured && selection ? (
          selection.todayLineup ? (
            <>
              <p className="mt-1 text-lg font-black">{selection.day.specialLabel || selection.day.label}</p>
              <ul className="mt-1 space-y-0.5 text-sm text-purple-100">
                {selection.lineup.slice(0, 3).map((entry) => (
                  <li key={entry.paradeId}><Link className="inline-flex min-h-11 items-center py-1 font-bold underline underline-offset-4 hover:text-parade-goldBright" href={`/schedule/${entry.paradeId}`}>{entry.timeLabel} · {entry.name}</Link></li>
                ))}
              </ul>
              <Link className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-parade-goldBright hover:underline" href={`/schedule#${selection.day.date}`}>
                Full lineup for today <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          ) : (
            <>
              <Link href={`/schedule/${featured.paradeId}`} className="mt-1 inline-flex min-h-11 items-center gap-2 text-xl font-black hover:underline">
                {featured.name} <ArrowRight className="h-4 w-4 shrink-0 text-parade-goldBright" aria-hidden="true" />
              </Link>
              <p className="text-sm font-semibold text-purple-100">{featured.weekdayDateLabel} · {featured.timeLabel} · {featured.route}</p>
            </>
          )
        ) : <p className="mt-2 text-sm text-purple-100">No upcoming parades are listed. Check the schedule for the latest posted lineup.</p>}
      </div>
      <ParadePlanningLinks compact route={featured?.route} routeInfo={featured?.route && !paradeRoutePdf(featured.route) ? `/schedule/${featured.paradeId}#${featured.paradeId}` : undefined} />
    </section>
  );
}

export function SameDayDowntownEvents({ events }: { events: CommunityEvent[] }) {
  if (!events.length) return null;
  return (
    <section aria-labelledby="same-day-downtown-heading" className="rounded-2xl border border-parade-gold/45 bg-parade-purpleDeep/65 p-4 sm:p-5">
      <p className="text-xs font-black uppercase tracking-widest text-parade-goldBright">Community calendar</p>
      <h2 id="same-day-downtown-heading" className="mt-1 text-xl font-black">Happening Downtown That Day</h2>
      <p className="mt-1 text-sm leading-6 text-purple-100">Local events on this parade date. These listings are separate from the parade lineup.</p>
      <ul className="mt-3 divide-y divide-white/15">
        {events.slice(0, 3).map((event) => (
          <li key={event.id} className="py-2">
            <Link className="inline-flex min-h-11 items-center gap-2 font-bold text-parade-goldBright hover:underline" href={`/events/${event.slug}`}>
              {event.title} <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <p className="text-sm text-purple-100">{formatCommunityEventDate(event)} · {event.venueName || event.locationLabel} · Hosted by {event.organization}{event.eventStatus === "sold-out" ? " · Sold out" : ""}</p>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap gap-x-5">
        <Link className="inline-flex min-h-11 items-center font-bold text-parade-goldBright hover:underline" href="/events">View Community Calendar</Link>
        <Link className="inline-flex min-h-11 items-center font-bold hover:underline" href="/submit-event">Submit an Event</Link>
      </div>
    </section>
  );
}
