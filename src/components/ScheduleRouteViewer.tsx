"use client";

import { ArrowUp, CalendarPlus, ChevronDown, Clock3, ExternalLink, MapPinned, Share2, ShieldCheck, Sparkles, X } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { FullScheduleShare } from "@/components/FullScheduleShare";
import { StatusPill } from "@/components/StatusPill";
import { createCountdownSnapshot, createParadeShareEvent, type CountdownSnapshot } from "@/lib/countdown-share";

const CountdownShareDialog = dynamic(() => import("@/components/CountdownShareDialog").then((module) => module.CountdownShareDialog), { ssr: false });

export type ParadeEntry = {
  id: string;
  time: string;
  name: string;
  route: string;
  routeNote?: string;
  sourceUrl?: string;
  endTime?: string;
};

export type ParadeDay = {
  date: string;
  label: string;
  specialLabel?: string;
  parades: ParadeEntry[];
};

export type ParadeSchedule = {
  season: string;
  title: string;
  source: {
    name: string;
    url: string;
  };
  lastTranscribedAt: string;
  displayDateRange: string;
  mardiGrasDay: string;
  defaultRouteNote: string;
  scheduleStatus: string;
  days: ParadeDay[];
};

type RouteMap = {
  name: string;
  anchor: string;
  officialMapUrl: string;
  officialSourceUrl: string;
  note: string;
};

type ScheduleRouteViewerProps = {
  schedule: ParadeSchedule;
  focusParadeId?: string;
};

type CalendarSelection = { parade: ParadeEntry; day: ParadeDay };
type TimedParade = ParadeEntry & { day: ParadeDay };
type ParadeTimeStatus = "start-passed" | "past-date";

const SCHEDULE_SHARE_BASE_URL = "https://mg251.xyz/schedule";

const routeMaps: RouteMap[] = [
  {
    name: "Route A",
    anchor: "route-map-a",
    officialMapUrl: "/api/route-maps/a",
    officialSourceUrl: "https://open-government-cityofmobile.hub.arcgis.com/documents/3482a62f130040138c7d0cdc21e1607b/explore",
    note: "Primary downtown loop used by most listed downtown parades."
  },
  {
    name: "Route B",
    anchor: "route-map-b",
    officialMapUrl: "/api/route-maps/b",
    officialSourceUrl: "https://open-government-cityofmobile.hub.arcgis.com/documents/124f95240da640e38439f1682bf21f22/explore",
    note: "Used when the official schedule lists Route B."
  },
  {
    name: "Route C",
    anchor: "route-map-c",
    officialMapUrl: "/api/route-maps/c",
    officialSourceUrl: "https://open-government-cityofmobile.hub.arcgis.com/documents/bb83c5525849406898e48a15182ef747/explore",
    note: "Used when the official schedule lists Route C."
  },
  {
    name: "Route D",
    anchor: "route-map-d",
    officialMapUrl: "/api/route-maps/d",
    officialSourceUrl: "https://open-government-cityofmobile.hub.arcgis.com/documents/a30125a0882c4e72a14609f3f766a303/explore",
    note: "Used when the official schedule lists Route D."
  },
  {
    name: "Route E",
    anchor: "route-map-e",
    officialMapUrl: "/api/route-maps/e",
    officialSourceUrl: "https://open-government-cityofmobile.hub.arcgis.com/documents/e1f05fce9a4b417cb8e8692c6f352604/explore",
    note: "Used when the official schedule lists Route E."
  },
  {
    name: "Route F",
    anchor: "route-map-f",
    officialMapUrl: "/api/route-maps/f",
    officialSourceUrl: "https://open-government-cityofmobile.hub.arcgis.com/documents/33b04ccc972a4db98a33b4cc74a29212/explore",
    note: "Used when the official schedule lists Route F."
  },
  {
    name: "Route G",
    anchor: "route-map-g",
    officialMapUrl: "/api/route-maps/g",
    officialSourceUrl: "https://open-government-cityofmobile.hub.arcgis.com/documents/c62292635da0426b8df80dd5cb86fe84/explore",
    note: "Used by Maids of Mirth in the official 2027 schedule."
  },
  {
    name: "Route H",
    anchor: "route-map-h",
    officialMapUrl: "/api/route-maps/h",
    officialSourceUrl: "https://open-government-cityofmobile.hub.arcgis.com/documents/31f62f9dd54641abac517a299d1d0934/explore",
    note: "Used when the official schedule lists Route H."
  },
  {
    name: "Route I",
    anchor: "route-map-i",
    officialMapUrl: "/api/route-maps/i",
    officialSourceUrl: "https://cityofmobile.maps.arcgis.com/sharing/rest/content/items/3f498871baf14712813cec3448537294/data",
    note: "Used by the February 6 Floral Parade and the combined King Felix III & Floral Parade on Lundi Gras."
  }
];

const routeMapByName = new Map(routeMaps.map((route) => [route.name, route]));

export function ScheduleRouteViewer({ schedule, focusParadeId }: ScheduleRouteViewerProps) {
  const [selectedRouteName, setSelectedRouteName] = useState<string | null>(null);
  const [selectedCalendar, setSelectedCalendar] = useState<CalendarSelection | null>(null);
  const [selectedShare, setSelectedShare] = useState<CountdownSnapshot | null>(null);
  const [routeFilter, setRouteFilter] = useState("All routes");
  const [now, setNow] = useState<Date | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const allParades = useMemo(() => schedule.days.flatMap((day) => day.parades.map((parade) => ({ ...parade, day }))), [schedule.days]);
  const firstParade = allParades[0];
  const selectedRoute = selectedRouteName ? routeMapByName.get(selectedRouteName) ?? null : null;
  const routeOptions = useMemo(() => Array.from(new Set(allParades.map((parade) => parade.route))).sort(), [allParades]);
  const filteredDays = useMemo(
    () => schedule.days
      .map((day) => ({ ...day, parades: routeFilter === "All routes" ? day.parades : day.parades.filter((parade) => parade.route === routeFilter) }))
      .filter((day) => day.parades.length > 0),
    [routeFilter, schedule.days]
  );
  const currentDateKey = now ? getCentralDateKey(now) : null;
  const focusedParade = focusParadeId ? allParades.find((parade) => parade.id === focusParadeId) ?? null : null;
  const nextParade = now ? findNextParade(allParades, now, routeFilter) : firstParade ?? null;
  const featuredParade = focusedParade ?? nextParade;

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    function updateBackToTopVisibility() {
      setShowBackToTop(window.scrollY > 700);
    }

    updateBackToTopVisibility();
    window.addEventListener("scroll", updateBackToTopVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateBackToTopVisibility);
  }, []);

  useEffect(() => {
    if (!selectedRouteName && !selectedCalendar) {
      return undefined;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [selectedCalendar, selectedRouteName]);

  function openRouteMap(routeName: string) {
    setSelectedRouteName(routeName);
  }

  function closeRouteMap() {
    setSelectedRouteName(null);
  }

  function openCalendar(parade: ParadeEntry, day: ParadeDay) {
    setSelectedCalendar({ parade, day });
  }

  function shareParade(parade: ParadeEntry, day: ParadeDay) {
    setSelectedShare(createCountdownSnapshot(Date.now(), createParadeShareEvent(parade, day)));
  }

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-gradient-to-br from-parade-purpleDeep via-parade-purpleDark to-parade-purple text-white">
      <span className="pointer-events-none absolute left-[-7rem] top-[-8rem] z-0 h-72 w-72 rounded-full bg-parade-gold/20 blur-3xl" aria-hidden="true" />
      <span className="pointer-events-none absolute right-[-8rem] top-[18rem] z-0 h-96 w-96 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-[-10rem] left-[20%] z-0 h-96 w-96 rounded-full bg-parade-gold/10 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_18%_8%,rgba(255,201,40,0.18),transparent_28%),radial-gradient(circle_at_78%_22%,rgba(255,255,255,0.10),transparent_32%),linear-gradient(180deg,rgba(23,4,47,0.05),rgba(23,4,47,0.34))]" aria-hidden="true" />

      <div className="relative z-10 mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-[1.55rem] border-2 border-[#ffd45a] bg-[radial-gradient(circle_at_86%_16%,rgba(255,212,90,0.22),transparent_25%),linear-gradient(118deg,#2b0645_0%,#4a0b70_48%,#7d259f_100%)] p-4 text-white shadow-[0_20px_55px_rgba(43,6,69,0.42)] sm:p-5">
          <span className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-[linear-gradient(90deg,#d69b16,#ffd45a,#fff2b5,#ffd45a,#d69b16)]" aria-hidden="true" />
          <span className="pointer-events-none absolute right-[-3.5rem] top-[-4.5rem] h-48 w-48 rounded-full border-[1.75rem] border-[#ffd45a]/15" aria-hidden="true" />
          <span className="pointer-events-none absolute bottom-[-5.5rem] right-[5rem] h-36 w-36 rounded-full border-[1.25rem] border-white/5" aria-hidden="true" />
          <span className="pointer-events-none absolute bottom-[-4rem] left-[-3rem] h-36 w-36 rounded-full bg-[#ffd45a]/10 blur-2xl" aria-hidden="true" />

          <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex min-w-0 items-start gap-3 sm:gap-4">
              <div className="mt-1 hidden sm:block"><BannerArtworkIcon kind="king" size="medium" /></div>
              <div>
                <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-parade-goldBright"><Sparkles className="h-4 w-4" aria-hidden="true" /> 2027 parade schedule</p>
                <h1 className="mt-2 text-3xl font-black leading-tight tracking-tight text-white drop-shadow-lg sm:text-4xl">2027 Mobile Mardi Gras Parade Schedule</h1>
                <p className="mt-2 text-base font-black text-parade-goldBright">{schedule.displayDateRange}</p>
                <p className="mt-2 max-w-3xl text-sm font-semibold leading-6 text-purple-100">
                  Parade start times in Central Time, with official route maps for the 2027 season.
                </p>
              </div>
            </div>

            <div className="shrink-0 lg:min-w-[17rem]">
              <ScheduleStat label="First parade" value={firstParade ? `${firstParade.day.label} • ${firstParade.time}` : "Posted"} />
            </div>
          </div>

          <div className="relative z-10 mt-4 flex flex-wrap gap-2">
            <a
              href="#all-route-maps"
              className="inline-flex items-center gap-2 rounded-full border border-[#fff2b5]/65 bg-[#ffd45a] px-4 py-2.5 text-sm font-black text-[#351052] shadow-glow transition hover:-translate-y-0.5 hover:bg-[#fff2b5]"
            >
              Route maps <MapPinned className="h-4 w-4" aria-hidden="true" />
            </a>
            <FullScheduleShare schedule={schedule} scheduleUrl={SCHEDULE_SHARE_BASE_URL} />
            <span className="inline-flex items-center gap-2 px-1 py-2.5 text-xs font-bold text-purple-100">
              <ShieldCheck className="h-4 w-4 text-parade-goldBright" aria-hidden="true" />
              Last verified {formatVerificationDate(schedule.lastTranscribedAt)}
            </span>
          </div>
        </section>

        {(!currentDateKey || currentDateKey <= "2026-12-22") && !focusParadeId ? <WarmupParade /> : null}

        {featuredParade ? (
          <FeaturedParadePanel
            entry={featuredParade}
            now={now}
            isFocused={Boolean(focusedParade)}
            onMap={openRouteMap}
            onCalendar={openCalendar}
            onShare={shareParade}
          />
        ) : (
          <section className="rounded-[1.35rem] border border-parade-gold/35 bg-white/10 p-5 text-white shadow-civic backdrop-blur">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-parade-goldBright">No later starts listed{routeFilter === "All routes" ? "" : ` for ${routeFilter}`}</p>
            <h2 className="mt-2 text-2xl font-black">The listed start times have passed.</h2>
            <p className="mt-2 text-sm font-semibold text-purple-100">Check the City’s updates for current parade activity. This schedule does not track live progress or finishing times.</p>
          </section>
        )}

        <section id="quick-parade-schedule" className="scroll-mt-28 space-y-4" aria-labelledby="quick-parade-schedule-heading">
          <div className="relative overflow-hidden rounded-[1.35rem] border-2 border-[#ffd45a] bg-[linear-gradient(120deg,#2b0645_0%,#591284_52%,#7d259f_100%)] text-white shadow-[0_18px_50px_rgba(214,155,22,0.28)]">
            <span className="pointer-events-none absolute bottom-[-5rem] right-[-3rem] h-44 w-44 rounded-full border-[1.75rem] border-[#ffd45a]/15" aria-hidden="true" />

            <div className="relative z-10 flex flex-col gap-3 bg-[linear-gradient(100deg,#d69b16_0%,#ffd45a_48%,#fff0a5_100%)] px-4 py-4 text-[#351052] md:flex-row md:items-end md:justify-between sm:px-5">
              <div className="flex items-center gap-3">
                <BannerArtworkIcon kind="jester" size="medium" />
                <div>
                  <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-[#591284]">
                    <Sparkles className="h-4 w-4" aria-hidden="true" /> Quick schedule
                  </p>
                  <h2 id="quick-parade-schedule-heading" className="mt-1 text-3xl font-black tracking-tight text-[#2b0645]">Daily parade listings</h2>
                </div>
              </div>
              <p className="max-w-2xl text-sm font-bold leading-6 text-[#4a0b70]">
                Select a date below to jump directly to that day’s lineup.
              </p>
            </div>

            <div className="relative z-10 p-4 sm:p-5">
              <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Jump to a schedule date">
                {filteredDays.map((day) => (
                  <a
                    key={day.date}
                    href={`#${day.date}`}
                    className="shrink-0 rounded-full border border-[#ffd45a]/80 bg-[#fffaf0] px-3 py-2 text-xs font-black uppercase tracking-wide text-[#4a0b70] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#ffd45a]"
                  >
                    {compactDateLabel(day.label)}
                  </a>
                ))}
              </div>

              <div className="mt-4 border-t border-[#ffd45a]/35 pt-4">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em] text-[#ffd45a]">
                  <BannerArtworkIcon kind="logo" size="small" /> Filter by route
                </div>
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Filter schedule by route">
                  {["All routes", ...routeOptions].map((route) => (
                    <button
                      key={route}
                      type="button"
                      onClick={() => setRouteFilter(route)}
                      aria-pressed={routeFilter === route}
                      className={`shrink-0 rounded-full border px-3 py-2 text-xs font-black uppercase tracking-wide transition ${routeFilter === route ? "border-[#ffd45a] bg-[#ffd45a] text-[#351052] shadow-glow" : "border-[#fff2b5]/60 bg-[#2b0645]/35 text-[#fffaf0] hover:border-[#ffd45a] hover:bg-[#2b0645]/60"}`}
                    >
                      {route}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {filteredDays.map((day) => {
              const isToday = currentDateKey === day.date;

              return (
              <section key={day.date} id={day.date} className={`scroll-mt-28 overflow-hidden rounded-[1.35rem] bg-parade-purpleDeep/62 shadow-card backdrop-blur ${isToday ? "border-2 border-parade-gold shadow-glow" : "border border-parade-gold/35"}`} aria-labelledby={`${day.date}-heading`}>
                <div className="border-b border-parade-gold/25 bg-gradient-to-r from-parade-purpleDeep via-parade-purpleDark to-parade-purple px-4 py-3 text-white sm:px-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.18em] text-parade-goldBright">{day.parades.length} parade{day.parades.length === 1 ? "" : "s"}</p>
                      <h3 id={`${day.date}-heading`} className="mt-1 text-xl font-black leading-tight text-white sm:text-2xl">{day.label}</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {isToday ? <StatusPill tone="gold">Today</StatusPill> : null}
                      {day.specialLabel ? <StatusPill tone="gold">{day.specialLabel}</StatusPill> : null}
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-parade-gold/20 bg-white/5">
                  {day.parades.map((parade) => {
                    const paradeStatus = now ? getParadeStatus(parade, day, now, currentDateKey) : null;

                    return (
                      <article key={parade.id} id={parade.id} className={`scroll-mt-28 px-4 py-3.5 transition hover:bg-white/10 sm:px-5 ${focusParadeId === parade.id ? "bg-parade-gold/10 ring-1 ring-inset ring-parade-gold/50" : ""}`}>
                        <div className="grid gap-3 md:grid-cols-[7.75rem_minmax(0,1fr)_auto] md:items-center">
                          <div className="inline-flex w-fit items-center rounded-full bg-parade-gold px-3 py-1.5 text-sm font-black uppercase tracking-wide text-parade-purpleDark shadow-glow">
                            {parade.time}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-lg font-black leading-tight text-white sm:text-xl">{parade.name}</h4>
                              {paradeStatus ? <ParadeStatusPill status={paradeStatus} /> : null}
                            </div>
                            {parade.routeNote ? (
                              <p className="mt-1 text-xs font-bold uppercase tracking-wide text-purple-100">{parade.sourceUrl ? parade.routeNote : "Route exception listed by official schedule"}</p>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap gap-2 md:justify-end">
                            {parade.sourceUrl ? (
                              <a href={parade.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-full border border-parade-gold/45 bg-white/10 px-3 py-2 text-xs font-black uppercase tracking-wide text-white">Organizer route info <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></a>
                            ) : (
                            <button
                              type="button"
                              onClick={() => openRouteMap(parade.route)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-parade-gold/45 bg-white/10 px-3 py-2 text-xs font-black uppercase tracking-wide text-white transition hover:-translate-y-0.5 hover:border-parade-gold hover:bg-parade-gold hover:text-parade-purpleDark"
                            >
                              {parade.route} map <MapPinned className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            )}
                            <button
                              type="button"
                              onClick={() => shareParade(parade, day)}
                              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-parade-gold/45 bg-white/10 px-3 py-2 text-xs font-black uppercase tracking-wide text-white transition hover:-translate-y-0.5 hover:border-parade-gold hover:bg-parade-gold hover:text-parade-purpleDark"
                              aria-label={`Share ${parade.name}`}
                              aria-haspopup="dialog"
                            >
                              <Share2 className="h-3.5 w-3.5" aria-hidden="true" /> Share
                            </button>
                            <button
                              type="button"
                              onClick={() => openCalendar(parade, day)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-parade-gold/45 bg-white/10 px-3 py-2 text-xs font-black uppercase tracking-wide text-white transition hover:-translate-y-0.5 hover:border-parade-gold hover:bg-parade-gold hover:text-parade-purpleDark"
                              aria-label={`Add ${parade.name} to calendar`}
                            >
                              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Calendar
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
              );
            })}
          </div>
        </section>

        <section className="rounded-[1.35rem] border border-parade-gold/35 bg-white/10 p-4 text-white shadow-civic backdrop-blur sm:p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-parade-goldBright" aria-hidden="true" />
            <p className="text-sm font-semibold leading-6 text-purple-100">
              {schedule.defaultRouteNote} MG251 lists Route A for downtown entries without a separate route note and preserves the specific route letters where the official schedule lists one.
            </p>
          </div>
        </section>

        <section id="all-route-maps" className="scroll-mt-28 space-y-5" aria-labelledby="all-route-maps-heading">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-parade-goldBright">Route maps</p>
              <h2 id="all-route-maps-heading" className="mt-1 text-3xl font-black tracking-tight text-white drop-shadow-lg">All route maps</h2>
            </div>
            <p className="max-w-2xl text-sm font-semibold leading-6 text-purple-100">
              Browse the full route-map set here, or open maps directly from the parade schedule above.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {routeMaps.map((route) => (
              <RouteMapCard key={route.name} route={route} onOpen={openRouteMap} />
            ))}
          </div>
        </section>

      </div>

      {selectedRoute ? <RouteMapDialog key={selectedRoute.name} route={selectedRoute} schedule={schedule} onClose={closeRouteMap} /> : null}
      {selectedCalendar ? <CalendarDialog selection={selectedCalendar} onClose={() => setSelectedCalendar(null)} /> : null}
      {selectedShare ? <CountdownShareDialog key={`${selectedShare.event.paradeId}-${selectedShare.at}`} snapshot={selectedShare} onClose={() => setSelectedShare(null)} /> : null}

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Back to top"
        aria-hidden={!showBackToTop || Boolean(selectedRoute) || Boolean(selectedCalendar) || Boolean(selectedShare)}
        tabIndex={showBackToTop && !selectedRoute && !selectedCalendar && !selectedShare ? 0 : -1}
        className={`fixed bottom-[calc(env(safe-area-inset-bottom)+5rem)] right-4 z-40 inline-flex h-12 items-center justify-center gap-2 rounded-full border-2 border-[#fff2b5] bg-parade-goldBright px-3 text-sm font-black text-parade-purpleDark shadow-[0_12px_35px_rgba(43,6,69,0.45)] transition-all duration-200 hover:-translate-y-1 hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-parade-gold/50 sm:bottom-6 sm:right-6 sm:px-5 ${
          showBackToTop && !selectedRoute && !selectedCalendar && !selectedShare
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        <ArrowUp className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:inline">Back to top</span>
      </button>
    </main>
  );
}

const WARMUP_SOURCE = "https://68venturesbowl.com/events-2/greers-markets-cashsaversal-com-mardi-gras/";
const WARMUP_MAP = "https://68venturesbowl.com/wp-content/uploads/2026/11/2026-Parade-Map_10.22.26-pdf.jpg";
const WARMUP_GREERS_LOGO = "https://upload.brickinc.net/chainfiles/340/creative/201509/635787543834952931-635713022864539120-greers_logo_black.png";
const WARMUP_BOWL_LOGO = "https://assets.simpleviewinc.com/simpleview/image/upload/c_limit%2Ch_1200%2Cq_75%2Cw_1200/v1/crm/mobilebay/68-Ventures-Bowl-Primary-Logo_B1511365-DD00-3522-35FE8FB6EAB6F470-b1510e5cf941c9d_b1512dba-f22c-6c0b-a1f870463c3f8b1f.png";
const WARMUP_SHARE_URL = "https://mg251.xyz/schedule#warmup-to-mardi-gras";
const WARMUP_TITLE = "68 Ventures Bowl — Greer’s Markets Mardi Gras Parade";

function WarmupParade() {
  const [shareStatus, setShareStatus] = useState("");
  const [showCalendar, setShowCalendar] = useState(false);
  const calendar = new URLSearchParams({
    action: "TEMPLATE",
    text: WARMUP_TITLE,
    dates: "20261223T003000Z/20261223T033000Z",
    details: "Warmup to Mardi Gras Season. Free public parade. Three-hour planning window; actual end time not confirmed. " + WARMUP_SOURCE,
    location: "Downtown Mobile, Alabama"
  });
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MG251//Parade Schedule//EN", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", "UID:68-ventures-bowl-2026@mg251.xyz", "DTSTAMP:20261203T150000Z",
    "DTSTART:20261223T003000Z", "DTEND:20261223T033000Z",
    "SUMMARY:68 Ventures Bowl - Greer’s Markets Mardi Gras Parade",
    "LOCATION:Downtown Mobile\\, Alabama",
    "DESCRIPTION:Warmup to Mardi Gras Season. Free public parade. Three-hour planning window. " + WARMUP_SOURCE,
    "URL:" + WARMUP_SOURCE, "END:VEVENT", "END:VCALENDAR", ""
  ].join("\r\n");

  function downloadCalendar() {
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "68-ventures-bowl-parade-2026.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function shareWarmup() {
    const text = "Warmup to Mardi Gras Season — December 22, 2026 at 6:30 PM CT, Downtown Mobile.";
    try {
      if (navigator.share) {
        await navigator.share({ title: WARMUP_TITLE, text, url: WARMUP_SHARE_URL });
        setShareStatus("");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text + " " + WARMUP_SHARE_URL);
        setShareStatus("Parade link copied.");
      } else {
        setShareStatus("Copy the parade link below.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setShareStatus("Copy the parade link below.");
    }
  }

  return (
    <section id="warmup-to-mardi-gras" className="scroll-mt-28 space-y-3" aria-labelledby="warmup-heading">
      <div className="flex items-center gap-3">
        <span className="h-0.5 flex-1 bg-parade-gold" aria-hidden="true" />
        <h2 id="warmup-heading" className="rounded-lg bg-parade-gold px-4 py-2 text-center text-sm font-black uppercase tracking-wide text-parade-purpleDark sm:text-xl">Warmup to Mardi Gras Season</h2>
        <span className="h-0.5 flex-1 bg-parade-gold" aria-hidden="true" />
      </div>
      <div className="grid gap-5 rounded-[1.55rem] border border-parade-gold bg-[#fff8e9] p-4 text-parade-purpleDark shadow-card sm:p-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div className="min-w-0 space-y-4">
          <div className="flex items-center gap-4">
            <a href={WARMUP_SOURCE} target="_blank" rel="noreferrer" aria-label="68 Ventures Bowl official parade details" className="relative block h-24 w-32 shrink-0">
              <Image src={WARMUP_BOWL_LOGO} alt="68 Ventures Bowl primary logo" fill unoptimized sizes="128px" className="object-contain" />
            </a>
            <span className="h-20 w-px bg-parade-purpleDark/25" aria-hidden="true" />
            <a href="https://www.greers.com/" target="_blank" rel="noreferrer" aria-label="Greer’s Markets official website" className="relative block h-20 w-full max-w-[14rem]">
              <Image src={WARMUP_GREERS_LOGO} alt="Greer’s Markets official logo" fill unoptimized sizes="224px" className="object-contain" />
            </a>
          </div>
          <div>
            <p className="text-lg font-black text-parade-purple">68 Ventures Bowl</p>
            <h3 className="mt-1 text-2xl font-black leading-tight sm:text-3xl">Greer’s Markets Mardi Gras Parade</h3>
          </div>
          <p className="flex items-start gap-2 font-bold"><Clock3 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> Tuesday, December 22, 2026 • 6:30 PM CT</p>
          <p className="flex items-start gap-2 font-bold"><MapPinned className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> Downtown Mobile, Alabama • Free admission</p>
          <p className="text-sm font-semibold leading-6">Mobile’s annual warmup to Carnival season, with floats from 20 mystic societies, beads and MoonPies.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setShowCalendar((value) => !value)} aria-expanded={showCalendar} aria-controls="warmup-calendar-options" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-parade-purpleDark px-4 py-2 text-sm font-black text-white"><CalendarPlus className="h-4 w-4" aria-hidden="true" /> Add to Calendar</button>
            <button type="button" onClick={shareWarmup} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-parade-purpleDark px-4 py-2 text-sm font-black"><Share2 className="h-4 w-4" aria-hidden="true" /> Share Parade</button>
          </div>
          {showCalendar ? <div id="warmup-calendar-options" className="flex flex-wrap items-center gap-3 rounded-xl border border-parade-purpleDark/25 p-3 text-sm">
            <a className="font-bold underline" href={`https://calendar.google.com/calendar/render?${calendar.toString()}`} target="_blank" rel="noreferrer">Google Calendar</a>
            <button type="button" onClick={downloadCalendar} className="font-bold underline">Apple / Outlook (.ics)</button>
            <p className="w-full text-xs">Calendar uses a three-hour planning window, not an official end time.</p>
          </div> : null}
          <p role="status" className="text-sm font-semibold">{shareStatus}</p>
          {shareStatus.startsWith("Copy") ? <a href={WARMUP_SHARE_URL} className="break-all text-sm underline">{WARMUP_SHARE_URL}</a> : null}
          <a href={WARMUP_SOURCE} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-bold underline underline-offset-2">Official parade details <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>
        </div>
        <div className="min-w-0">
          <a href={WARMUP_MAP} target="_blank" rel="noreferrer" className="block rounded-2xl border border-parade-gold/50 bg-white p-2 shadow-civic" aria-label="Open full 2026 Bowl parade route map">
            <div className="relative h-80 w-full sm:h-[27rem]"><Image src={WARMUP_MAP} alt="Official December 22, 2026 68 Ventures Bowl parade route map, including start and finish" fill unoptimized sizes="(min-width: 1024px) 40vw, 100vw" className="object-contain" /></div>
            <span className="mt-2 flex items-center justify-center gap-2 text-sm font-black">Enlarge official parade route <ExternalLink className="h-4 w-4" aria-hidden="true" /></span>
          </a>
          <p className="mt-2 text-center text-xs font-semibold">Route source: 68 Ventures Bowl • 2026</p>
        </div>
      </div>
    </section>
  );
}

function ScheduleStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#fff2b5]/70 bg-[linear-gradient(120deg,rgba(255,212,90,0.24),rgba(255,255,255,0.10))] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_25px_rgba(31,3,55,0.24)] backdrop-blur">
      <p className="text-[0.65rem] font-black uppercase tracking-[0.16em] text-[#ffd45a]">{label}</p>
      <p className="mt-1 text-sm font-black leading-tight text-[#fffaf0] sm:text-base">{value}</p>
    </div>
  );
}

function FeaturedParadePanel({
  entry,
  now,
  isFocused,
  onMap,
  onCalendar,
  onShare
}: {
  entry: TimedParade;
  now: Date | null;
  isFocused: boolean;
  onMap: (routeName: string) => void;
  onCalendar: (parade: ParadeEntry, day: ParadeDay) => void;
  onShare: (parade: ParadeEntry, day: ParadeDay) => void;
}) {
  const start = getParadeStart(entry, entry.day);
  const countdownMilliseconds = now ? start.getTime() - now.getTime() : null;

  return (
    <section className="relative overflow-hidden rounded-[1.45rem] border-2 border-[#ffd45a] bg-[linear-gradient(120deg,#2b0645_0%,#591284_48%,#8a2bad_100%)] p-5 text-white shadow-[0_20px_55px_rgba(214,155,22,0.32)] sm:p-6">
      <span className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-[linear-gradient(90deg,#d69b16_0%,#ffd45a_30%,#fff2b5_50%,#ffd45a_70%,#d69b16_100%)]" aria-hidden="true" />
      <span className="pointer-events-none absolute right-[-3rem] top-[-4rem] h-48 w-48 rounded-full border-[2rem] border-[#ffd45a]/15" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-[-6rem] left-[35%] h-44 w-44 rounded-full bg-[#ffd45a]/15 blur-3xl" aria-hidden="true" />
      <div className="relative z-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="flex items-start gap-4">
          <span className="hidden sm:block"><BannerArtworkIcon kind="king" size="large" /></span>
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-[#ffd45a] px-3 py-1.5 text-xs font-black uppercase tracking-[0.18em] text-[#3b075f] shadow-md">
              <Clock3 className="h-4 w-4" aria-hidden="true" /> {isFocused ? "Shared parade" : "Next scheduled parade"}
            </p>
            <h2 className="mt-2 text-2xl font-black leading-tight text-[#fffaf0] drop-shadow-lg sm:text-3xl">{entry.name}</h2>
            <p className="mt-1 text-sm font-black text-[#ffd45a] sm:text-base">
              {formatParadeShareDate(entry.day.date)} • {entry.time} • {entry.route}
            </p>
            {!isFocused ? <NextParadeCountdown milliseconds={countdownMilliseconds} scheduledStart={`${formatParadeShareDate(entry.day.date)} at ${entry.time} Central Time`} /> : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 lg:max-w-[28rem] lg:justify-end">
          <a href={`#${entry.id}`} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#ffd45a] px-4 py-2.5 text-sm font-black text-[#3b075f] shadow-md transition hover:-translate-y-0.5 hover:bg-[#ffe584]">
            View listing <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </a>
          {entry.sourceUrl ? (
            <a href={entry.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border border-[#fff2b5] bg-[#fffaf0] px-4 py-2.5 text-sm font-black text-[#4a0b70]">Organizer route info <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>
          ) : (
          <button type="button" onClick={() => onMap(entry.route)} className="inline-flex items-center justify-center gap-2 rounded-full border border-[#fff2b5] bg-[#fffaf0] px-4 py-2.5 text-sm font-black text-[#4a0b70] shadow-sm transition hover:-translate-y-0.5 hover:bg-white">
            {entry.route} map <MapPinned className="h-4 w-4" aria-hidden="true" />
          </button>
          )}
          <button type="button" onClick={() => onCalendar(entry, entry.day)} className="inline-flex items-center justify-center gap-2 rounded-full border border-[#ffd45a]/70 bg-[#2b0645]/35 px-4 py-2.5 text-sm font-black text-[#fffaf0] transition hover:-translate-y-0.5 hover:bg-[#2b0645]/55">
            Calendar <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => onShare(entry, entry.day)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#ffd45a]/70 bg-[#2b0645]/35 px-4 py-2.5 text-sm font-black text-[#fffaf0] transition hover:-translate-y-0.5 hover:bg-[#2b0645]/55" aria-label={`Share ${entry.name}`} aria-haspopup="dialog">
            <Share2 className="h-4 w-4" aria-hidden="true" /> Share
          </button>
        </div>
      </div>
    </section>
  );
}

function NextParadeCountdown({ milliseconds, scheduledStart }: { milliseconds: number | null; scheduledStart: string }) {
  if (milliseconds !== null && milliseconds <= 0) {
    return <p className="mt-2 text-sm font-bold text-[#fff2d0]">The scheduled start time has passed. Check official updates for current activity.</p>;
  }

  const totalSeconds = milliseconds === null ? null : Math.floor(milliseconds / 1000);
  const values = [
    { label: "Days", value: totalSeconds === null ? null : Math.floor(totalSeconds / 86400) },
    { label: "Hours", value: totalSeconds === null ? null : Math.floor((totalSeconds % 86400) / 3600) },
    { label: "Min", value: totalSeconds === null ? null : Math.floor((totalSeconds % 3600) / 60) },
    { label: "Sec", value: totalSeconds === null ? null : totalSeconds % 60 }
  ];

  return (
    <>
      <p className="sr-only">Countdown to the scheduled start: {scheduledStart}. Live parade progress is not tracked.</p>
      <div className="mt-2 flex max-w-[19rem] gap-1.5" aria-hidden="true">
        {values.map(({ label, value }) => (
          <div key={label} className="min-w-0 flex-1 rounded-lg border border-[#ffd45a]/40 bg-[#2b0645]/55 px-1.5 py-1 text-center shadow-sm ring-1 ring-white/5">
            <p className="text-base font-black leading-none tabular-nums text-[#ffd45a]">
              {value === null ? "--" : String(value).padStart(2, "0")}
            </p>
            <p className="mt-0.5 text-[0.52rem] font-black uppercase leading-none tracking-[0.12em] text-[#fff2d0]">{label}</p>
          </div>
        ))}
      </div>
    </>
  );
}

function BannerArtworkIcon({ kind, size }: { kind: "jester" | "logo" | "king"; size: "small" | "medium" | "large" }) {
  const sizeClass = size === "large" ? "h-16 w-16 border-4" : size === "medium" ? "h-12 w-12 border-[3px]" : "h-7 w-7 border-2";
  const source = kind === "jester"
    ? "/images/schedule/mardi-gras-jester-icon.webp"
    : kind === "king"
      ? "/images/schedule/mardi-gras-king-icon.webp"
      : "/images/mardi-gras-mobile-logo.png";

  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-full border-[#fff2b5] bg-[#2b0645] shadow-[0_0_24px_rgba(255,212,90,0.48)] ring-2 ring-[#d69b16]/35 ${sizeClass}`} aria-hidden="true">
      <Image
        src={source}
        alt=""
        fill
        sizes={size === "large" ? "64px" : size === "medium" ? "48px" : "28px"}
        className="object-cover"
      />
    </span>
  );
}

function ParadeStatusPill({ status }: { status: ParadeTimeStatus }) {
  if (status === "start-passed") {
    return <span className="rounded-full bg-parade-gold px-2.5 py-1 text-[0.65rem] font-black uppercase tracking-wide text-parade-purpleDark shadow-glow">Scheduled start passed</span>;
  }

  return <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[0.65rem] font-black uppercase tracking-wide text-purple-100">Past scheduled date</span>;
}

function CalendarDialog({ selection, onClose }: { selection: CalendarSelection; onClose: () => void }) {
  const { parade, day } = selection;
  const dialogRef = useScheduleDialog();

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none items-center justify-center overflow-y-auto border-0 bg-black/75 p-4 text-white backdrop-blur-sm backdrop:bg-transparent open:flex"
      aria-labelledby="calendar-dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-[1.5rem] border border-parade-gold/45 bg-parade-purpleDeep text-white shadow-card">
        <div className="flex items-start justify-between gap-4 border-b border-parade-gold/25 bg-gradient-to-r from-parade-purpleDeep via-parade-purpleDark to-parade-purple px-5 py-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.18em] text-parade-goldBright">Add to calendar</p>
            <h2 id="calendar-dialog-title" className="mt-1 text-2xl font-black">{parade.name}</h2>
            <p className="mt-2 text-sm font-bold text-purple-100">{formatParadeShareDate(day.date)} • {parade.time} CT</p>
          </div>
          <button type="button" onClick={onClose} data-dialog-initial-focus className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/15" aria-label="Close calendar options">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-3 p-5 sm:grid-cols-2">
          <a href={buildGoogleCalendarUrl(parade, day)} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-parade-gold px-4 py-3 text-sm font-black text-parade-purpleDark shadow-glow transition hover:-translate-y-0.5 hover:bg-parade-goldBright">
            Google Calendar <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
          <a href={`/api/parades/${parade.id}/ics`} className="inline-flex items-center justify-center gap-2 rounded-full border border-parade-gold/40 bg-white/10 px-4 py-3 text-sm font-black text-white transition hover:-translate-y-0.5 hover:bg-white/15">
            Apple / Outlook <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
        <p className="px-5 pb-5 text-xs font-semibold leading-5 text-purple-100">Calendar entries use a three-hour planning window. Confirm final times and changes before attending.</p>
      </div>
    </dialog>
  );
}

function RouteMapImage({ route, eager = false }: { route: RouteMap; eager?: boolean }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="absolute inset-0 grid place-items-center px-4 text-center text-sm font-semibold text-parade-purpleDark">
        Map image unavailable. Open the official PDF to view the route.
      </span>
    );
  }

  return (
    <Image
      src={`/route-maps/${route.anchor.slice(-1)}.webp`}
      alt={`${route.name} — full official City of Mobile parade map`}
      fill
      unoptimized
      sizes={eager ? "100vw" : "(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"}
      loading={eager ? "eager" : "lazy"}
      className="object-contain"
      onError={() => setFailed(true)}
    />
  );
}

function RouteMapCard({ route, onOpen }: { route: RouteMap; onOpen: (routeName: string) => void }) {
  return (
    <article id={route.anchor} className="scroll-mt-48 overflow-hidden rounded-[1.35rem] border border-parade-gold/35 bg-parade-purpleDeep/65 text-white shadow-card backdrop-blur sm:scroll-mt-28">
      <div className="border-b border-parade-gold/25 bg-gradient-to-r from-parade-purpleDeep via-parade-purpleDark to-parade-purple px-4 py-3 text-white">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.16em] text-parade-goldBright">Route map</p>
            <h3 className="text-xl font-black text-white">{route.name}</h3>
          </div>
          <button
            type="button"
            onClick={() => onOpen(route.name)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-black uppercase tracking-wide text-white transition hover:bg-white/15"
          >
            Enlarge <MapPinned className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <button type="button" onClick={() => onOpen(route.name)} className="block w-full bg-white/10 p-2 text-left" aria-label={`Open ${route.name} map`}>
        <div className="relative h-72 overflow-hidden rounded-2xl border border-parade-gold/40 bg-white shadow-civic sm:h-80">
          <RouteMapImage route={route} />
           
        </div>
      </button>
      <p className="px-4 pb-4 text-sm font-semibold leading-6 text-purple-100">{route.note}</p>
    </article>
  );
}

function RouteMapDialog({ route, schedule, onClose }: { route: RouteMap; schedule: ParadeSchedule; onClose: () => void }) {
  const dialogRef = useScheduleDialog();
  const [zoom, setZoom] = useState(1);
  const routeParades = schedule.days.flatMap((day) =>
    day.parades
      .filter((parade) => parade.route === route.name)
      .map((parade) => `${day.label}: ${parade.time} — ${parade.name}`)
  );

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none items-start justify-center overflow-y-auto border-0 bg-black/75 px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+1rem)] text-white backdrop-blur-sm backdrop:bg-transparent open:flex sm:items-center sm:p-4"
      aria-labelledby="route-map-dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="max-h-[calc(100dvh-2rem)] w-full overflow-hidden rounded-[1.5rem] border border-parade-gold/40 bg-parade-purpleDeep shadow-card sm:max-w-5xl">
        <div className="flex items-start justify-between gap-4 border-b border-parade-gold/25 bg-gradient-to-r from-parade-purpleDeep via-parade-purpleDark to-parade-purple px-4 py-3 text-white sm:px-5 sm:py-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.18em] text-parade-goldBright">Route map</p>
            <h2 id="route-map-dialog-title" className="mt-1 text-2xl font-black text-white">{route.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-dialog-initial-focus
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/15"
            aria-label="Close route map"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[calc(100dvh-7rem)] overflow-y-auto p-3 text-white sm:p-5">
          <div className="overflow-hidden rounded-2xl border border-parade-gold/35 bg-white shadow-civic">
            <div className="flex flex-wrap items-center gap-2 border-b border-parade-gold/35 bg-parade-purpleDark px-3 py-2 text-white">
              <button type="button" onClick={() => setZoom((value) => Math.max(1, value - 1))} disabled={zoom === 1} aria-label="Zoom out" className="min-h-11 min-w-11 rounded-lg border border-white/40 text-lg font-black disabled:opacity-40">−</button>
              <button type="button" onClick={() => setZoom(1)} className="min-h-11 rounded-lg border border-white/40 px-3 text-sm font-bold">Fit map</button>
              <button type="button" onClick={() => setZoom((value) => Math.min(4, value + 1))} disabled={zoom === 4} aria-label="Zoom in" className="min-h-11 min-w-11 rounded-lg border border-white/40 text-lg font-black disabled:opacity-40">+</button>
              <span className="text-sm font-semibold" aria-live="polite">{zoom * 100}%</span>
            </div>
            <div role="region" aria-label="Route map, scroll to pan when zoomed" tabIndex={0} className="h-[52dvh] min-h-[14rem] w-full overflow-auto bg-white sm:h-[68vh]">
              <div className="relative" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
                <RouteMapImage route={route} eager />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-parade-gold/35 bg-parade-purpleDark px-3 py-2 text-white">
              <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.14em] text-parade-goldBright">
                <BannerArtworkIcon kind="logo" size="small" /> MG251 Route Map
              </span>
              <a
                href={route.officialMapUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold leading-6 text-white underline underline-offset-2"
              >
                Open original PDF <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              <a
                href={route.officialSourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-purple-100 underline decoration-white/30 underline-offset-2 transition hover:text-white"
              >
                Source: City of Mobile GIS <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="mt-4">
            <div>
              <p className="text-sm font-bold leading-6 text-purple-100">{route.note}</p>
              {routeParades.length > 0 ? (
                <details className="mt-3 rounded-2xl border border-parade-gold/25 bg-white/10 p-4">
                  <summary className="cursor-pointer text-xs font-black uppercase tracking-[0.16em] text-parade-goldBright">
                    Listed parades on {route.name} ({routeParades.length})
                  </summary>
                  <ul className="mt-3 grid gap-1.5 text-sm font-semibold leading-6 text-purple-100">
                    {routeParades.map((parade) => (
                      <li key={parade}>{parade}</li>
                    ))}
                  </ul>
                </details>
              ) : (
                <p className="mt-3 rounded-2xl border border-parade-gold/25 bg-white/10 p-4 text-sm font-semibold leading-6 text-purple-100">
                  No parade in this 2027 MG251 transcription currently uses {route.name}, but the map remains available for reference.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}

function useScheduleDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // A native modal puts the rest of the page in the browser's inert layer and
    // keeps keyboard focus inside the dialog, including the embedded map.
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-dialog-initial-focus]")?.focus({ preventScroll: true });

    return () => {
      if (dialog.open) dialog.close();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return dialogRef;
}

function compactDateLabel(label: string) {
  return label.replace(/^\w+,\s*/, "").replace("January", "Jan.").replace("February", "Feb.");
}

function buildParadeShareUrl(paradeId: string) {
  return `${SCHEDULE_SHARE_BASE_URL}/${encodeURIComponent(paradeId)}`;
}

function formatParadeShareDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Chicago"
  }).format(new Date(`${value}T12:00:00-06:00`));
}

function formatVerificationDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Chicago"
  }).format(new Date(`${value}T12:00:00-05:00`));
}

function getCentralDateKey(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "America/Chicago"
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function getParadeStart(parade: ParadeEntry, day: ParadeDay) {
  const { hour, minute } = parseParadeTime(parade.time);
  return new Date(`${day.date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00-06:00`);
}

function parseParadeTime(value: string) {
  if (value.toLowerCase() === "noon") {
    return { hour: 12, minute: 0 };
  }

  const match = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) {
    return { hour: 12, minute: 0 };
  }

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const period = match[3].toUpperCase();
  if (period === "AM" && hour === 12) hour = 0;
  if (period === "PM" && hour !== 12) hour += 12;
  return { hour, minute };
}

function findNextParade(parades: TimedParade[], now: Date, routeFilter: string) {
  return parades
    .filter((parade) => routeFilter === "All routes" || parade.route === routeFilter)
    .find((parade) => getParadeStart(parade, parade.day).getTime() > now.getTime()) ?? null;
}

function getParadeStatus(parade: ParadeEntry, day: ParadeDay, now: Date, currentDateKey: string | null): ParadeTimeStatus | null {
  const start = getParadeStart(parade, day).getTime();
  if (currentDateKey && currentDateKey > day.date) return "past-date";
  if (now.getTime() >= start) return "start-passed";
  return null;
}

function buildGoogleCalendarUrl(parade: ParadeEntry, day: ParadeDay) {
  const start = getParadeStart(parade, day);
  const end = parade.endTime ? getParadeStart({ ...parade, time: parade.endTime }, day) : new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: parade.name,
    dates: `${formatCalendarUtc(start)}/${formatCalendarUtc(end)}`,
    details: `Mobile Mardi Gras 2027 parade. ${parade.route}. Verify schedule details before attending. ${parade.sourceUrl ?? buildParadeShareUrl(parade.id)}`,
    location: `Mobile, Alabama — ${parade.route}`
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function formatCalendarUtc(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}
