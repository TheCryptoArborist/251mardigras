"use client";

import { CalendarDays, Share2, Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ETRUSCANS_2028_COUNTDOWNS, createCountdownSnapshot, getTimeRemaining, type CountdownSnapshot } from "@/lib/countdown-share";
import styles from "./etruscans-2028-countdowns.module.css";

const CountdownShareDialog = dynamic(() => import("@/components/CountdownShareDialog").then((module) => module.CountdownShareDialog), { ssr: false });

const units = [
  { key: "days", label: "Days" },
  { key: "hours", label: "Hours" },
  { key: "minutes", label: "Minutes" },
  { key: "seconds", label: "Seconds" }
] as const;

export function Etruscans2028Countdowns() {
  const [now, setNow] = useState<number | null>(null);
  const [shareSnapshot, setShareSnapshot] = useState<CountdownSnapshot | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-6">
      {ETRUSCANS_2028_COUNTDOWNS.map((milestone) => {
        const headingId = `etruscans-2028-${milestone.id}-heading`;
        const timeLeft = now === null ? null : getTimeRemaining(now, milestone.event.startsAt);
        const isComplete = timeLeft !== null && timeLeft.totalMilliseconds === 0;
        const isReveal = milestone.id === "theme-reveal";
        const mysterious = isReveal && !isComplete;
        const Icon = isReveal ? Sparkles : CalendarDays;
        const shareLabel = isReveal ? "Share theme reveal countdown" : "Share ball countdown";

        return (
          <section key={milestone.id} aria-labelledby={headingId} className={`relative isolate flex min-w-0 flex-col gap-4 overflow-hidden rounded-[1.25rem] border bg-parade-purpleDeep/55 p-4 shadow-card sm:gap-5 sm:p-6 ${mysterious ? "border-[#e5c5ff]/50" : "border-parade-gold/35"}`}>
            {mysterious ? (
              <div aria-hidden="true" className={styles.mystery}>
                <span className={styles.mist} />
                <span className={styles.glint} />
                <span className={styles.glint} />
                <span className={styles.glint} />
              </div>
            ) : null}
            <div className="flex items-start gap-3 sm:gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-parade-gold/35 bg-parade-gold/10 text-parade-goldBright sm:h-12 sm:w-12">
                <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id={headingId} className="text-xl font-black tracking-tight text-white sm:text-[1.65rem]">{milestone.title}</h2>
                <time dateTime={milestone.dateTime} className="mt-1 block text-sm font-semibold text-purple-100">
                  {milestone.event.weekdayDateLabel} <span className="whitespace-nowrap">· {milestone.event.timeLabel}</span>
                </time>
              </div>
            </div>
            {isComplete ? (
              <p role="status" className="grid min-h-[4.25rem] place-items-center rounded-xl border border-parade-gold/25 bg-white/5 p-3 text-center text-sm font-bold text-parade-goldBright sm:min-h-[5.5rem]">
                {milestone.reached}
              </p>
            ) : (
              <div role="timer" aria-labelledby={headingId} className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
                {units.map(({ key, label }) => (
                  <div key={key} className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl border border-parade-gold/25 bg-black/20 px-0.5 py-3 text-center sm:py-4">
                    <span className="text-[clamp(1.2rem,6.2vw,2.55rem)] font-black leading-none tracking-tight text-parade-goldBright tabular-nums">
                      {timeLeft === null ? "—" : String(timeLeft[key]).padStart(2, "0")}
                    </span>
                    <span className="text-[clamp(0.52rem,1.75vw,0.65rem)] font-bold uppercase leading-tight tracking-wide text-purple-100 sm:tracking-wider">{label}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2">
              <button type="button" aria-haspopup="dialog" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-parade-gold/45 bg-white/5 px-3.5 py-2 text-sm font-black text-parade-goldBright transition hover:bg-parade-goldBright hover:text-parade-purpleDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-parade-goldBright" onClick={() => setShareSnapshot(createCountdownSnapshot(Date.now(), milestone.event))}>
                <Share2 className="h-4 w-4" aria-hidden="true" /> {shareLabel}
              </button>
              {mysterious ? <p className="text-xs font-semibold text-[#e5c5ff]">The theme is still under wraps.</p> : null}
            </div>
          </section>
        );
      })}
      {shareSnapshot ? <CountdownShareDialog snapshot={shareSnapshot} onClose={() => setShareSnapshot(null)} /> : null}
    </div>
  );
}
