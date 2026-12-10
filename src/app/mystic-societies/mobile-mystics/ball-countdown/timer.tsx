"use client";

import { Share2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { createCountdownSnapshot, getTimeRemaining, type CountdownSnapshot } from "@/lib/countdown-share";
import { MOBILE_MYSTICS_BALL_COUNTDOWN } from "@/lib/mobile-mystics";
import styles from "./countdown.module.css";

const CountdownShareDialog = dynamic(() => import("@/components/CountdownShareDialog").then((module) => module.CountdownShareDialog), { ssr: false });
const { event } = MOBILE_MYSTICS_BALL_COUNTDOWN;

export function MobileMysticsTimer({ initialNow }: { initialNow: number }) {
  const [now, setNow] = useState(initialNow);
  const [shareSnapshot, setShareSnapshot] = useState<CountdownSnapshot | null>(null);
  const time = getTimeRemaining(now, event.startsAt);
  const expired = time.totalMilliseconds === 0;

  useEffect(() => {
    if (expired) return;
    const update = () => setNow(Date.now());
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [expired]);

  return (
    <div className={styles.timer}>
      <p id="mobile-mystics-timer-label" className={styles.eyebrow}>Live ball countdown</p>
      {expired ? (
        <p role="status" className={styles.arrived}>The scheduled ball time has arrived.</p>
      ) : (
        <div role="timer" aria-labelledby="mobile-mystics-timer-label" className={styles.units}>
          {(["days", "hours", "minutes", "seconds"] as const).map((unit) => (
            <div key={unit} className={styles.unit}>
              <b>{String(time[unit]).padStart(2, "0")}</b>
              <span>{unit}</span>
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
