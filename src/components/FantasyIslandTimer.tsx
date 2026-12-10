"use client";

import { Share2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import styles from "@/components/fantasy-island.module.css";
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
    <div className={styles.timer}>
      <p id="fantasy-island-timer-label" className={styles.eyebrow}>Live ball countdown</p>
      {expired ? (
        <p role="status" className={styles.arrived}>The scheduled ball time has arrived.</p>
      ) : (
        <div role="timer" aria-labelledby="fantasy-island-timer-label" className={styles.units}>
          {units.map(({ label, value }) => (
            <div key={label} className={styles.unit}>
              <b>{String(value).padStart(2, "0")}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
      )}
      <button type="button" aria-haspopup="dialog" onClick={() => setShareSnapshot(createCountdownSnapshot(Date.now(), event))} className={styles.share}>
        <Share2 aria-hidden="true" /> Share countdown
      </button>
      {shareSnapshot ? <CountdownShareDialog snapshot={shareSnapshot} onClose={() => setShareSnapshot(null)} /> : null}
    </div>
  );
}
