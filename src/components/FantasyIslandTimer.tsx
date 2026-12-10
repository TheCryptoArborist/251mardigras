"use client";

import { Share2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { FANTASY_ISLAND_COUNTDOWN, createCountdownSnapshot, getTimeRemaining, type CountdownSnapshot } from "@/lib/countdown-share";

const CountdownShareDialog = dynamic(() => import("@/components/CountdownShareDialog").then((module) => module.CountdownShareDialog), { ssr: false });
const event = FANTASY_ISLAND_COUNTDOWN.event;

export function FantasyIslandTimer({ initialNow }: { initialNow: number }) {
  const [now, setNow] = useState(initialNow);
  const [shareSnapshot, setShareSnapshot] = useState<CountdownSnapshot | null>(null);
  const time = getTimeRemaining(now, event.startsAt);
  const expired = time.totalMilliseconds === 0;

  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const units = [
    { label: "Days", value: time.days },
    { label: "Hours", value: time.hours },
    { label: "Minutes", value: time.minutes },
    { label: "Seconds", value: time.seconds }
  ];

  return (
    <div className="mt-7 sm:mt-9">
      <p id="fantasy-island-timer-label" className="text-[0.7rem] font-bold uppercase tracking-[0.25em] text-[#b5ddd2]">Live ball countdown</p>
      {expired ? (
        <p role="status" className="mt-3 rounded-2xl border border-[#fadd90]/40 bg-[#062b2e]/65 px-4 py-5 text-lg font-semibold text-[#fadd90]">The scheduled ball time has arrived.</p>
      ) : (
        <div role="timer" aria-labelledby="fantasy-island-timer-label" className="mt-3 grid max-w-[37rem] grid-cols-4 gap-2 sm:gap-3">
          {units.map(({ label, value }) => (
            <div key={label} className="min-w-0 rounded-xl border border-[#a6d5c9]/35 bg-[#062b2e]/70 px-1 py-3 text-center sm:rounded-2xl sm:py-4">
              <span className="block text-[clamp(1.5rem,7.2vw,3.25rem)] font-black leading-none tracking-tight tabular-nums text-[#fadd90]">{String(value).padStart(2, "0")}</span>
              <span className="mt-2 block text-[clamp(0.5rem,1.85vw,0.68rem)] font-bold uppercase tracking-[0.09em] text-[#c7e7de] sm:tracking-[0.16em]">{label}</span>
            </div>
          ))}
        </div>
      )}
      <button type="button" aria-haspopup="dialog" onClick={() => setShareSnapshot(createCountdownSnapshot(Date.now(), event))} className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#fadd90] px-5 py-2.5 text-sm font-black text-[#173331] shadow-lg transition hover:bg-[#fff0bd] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#fadd90] sm:mt-6">
        <Share2 className="h-4 w-4" aria-hidden="true" /> Share countdown
      </button>
      {shareSnapshot ? <CountdownShareDialog snapshot={shareSnapshot} onClose={() => setShareSnapshot(null)} /> : null}
    </div>
  );
}
