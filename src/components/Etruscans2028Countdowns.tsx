"use client";

import { CalendarDays, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { getTimeRemaining } from "@/lib/countdown-share";
import { ETRUSCANS_2028_MILESTONES, formatEtruscansMilestone } from "@/lib/etruscans-2028";

const units = [
  { key: "days", label: "Days" },
  { key: "hours", label: "Hours" },
  { key: "minutes", label: "Minutes" },
  { key: "seconds", label: "Seconds" }
] as const;

const milestones = ETRUSCANS_2028_MILESTONES.map((milestone) => ({
  ...milestone,
  startsAt: Date.parse(milestone.dateTime),
  ...formatEtruscansMilestone(milestone.dateTime)
}));

export function Etruscans2028Countdowns() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-6">
      {milestones.map((milestone) => {
        const headingId = `etruscans-2028-${milestone.id}-heading`;
        const timeLeft = now === null ? null : getTimeRemaining(now, milestone.startsAt);
        const isComplete = timeLeft !== null && timeLeft.totalMilliseconds === 0;
        const Icon = milestone.id === "ball" ? CalendarDays : Sparkles;

        return (
          <section key={milestone.id} aria-labelledby={headingId} className="flex min-w-0 flex-col gap-4 rounded-[1.25rem] border border-parade-gold/35 bg-parade-purpleDeep/55 p-4 shadow-card sm:gap-5 sm:p-6">
            <div className="flex items-start gap-3 sm:gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-parade-gold/35 bg-parade-gold/10 text-parade-goldBright sm:h-12 sm:w-12">
                <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id={headingId} className="text-xl font-black tracking-tight text-white sm:text-[1.65rem]">{milestone.title}</h2>
                <time dateTime={milestone.dateTime} className="mt-1 block text-sm font-semibold text-purple-100">
                  {milestone.dateLabel} <span className="whitespace-nowrap">· {milestone.timeLabel}</span>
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
          </section>
        );
      })}
    </div>
  );
}
