"use client";

import Link from "next/link";
import { TrafficCone, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { isAnnouncementActive } from "@/lib/announcement-policy";
import { MLK_CONSTRUCTION } from "@/lib/mlk-construction-notice";

export function MlkConstructionAdvisory({ initialNow }: { initialNow?: number }) {
  const [now, setNow] = useState(initialNow);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 60_000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, []);
  if (now === undefined || !isAnnouncementActive(MLK_CONSTRUCTION, now)) return null;

  return (
    <aside aria-label="MLK Avenue traffic advisory" className="flex min-w-0 items-start gap-3 rounded-xl border border-parade-gold/60 bg-parade-cream p-3 text-parade-purpleDark sm:items-center">
      <TrafficCone className="mt-0.5 h-5 w-5 shrink-0 text-parade-purple" aria-hidden="true" />
      <Link href={MLK_CONSTRUCTION.path} className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-parade-purple">
        <span className="min-w-0">
          <span className="block text-sm font-black">{MLK_CONSTRUCTION.headline}</span>
          <span className="block text-xs leading-5 text-parade-muted">Feb. 8–9 · Routes D &amp; B · No schedule changes announced.</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold underline underline-offset-2">View details <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
      </Link>
    </aside>
  );
}
