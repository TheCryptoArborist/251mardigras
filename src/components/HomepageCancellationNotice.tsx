"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { homepageAnnouncementMode, HOMEPAGE_FULL_SIZE_MS } from "@/lib/announcement-policy";
import { BOWL_CANCELLATION } from "@/lib/homepage-cancellation-notice";

export function HomepageCancellationNotice({ initialNow }: { initialNow: number }) {
  const [mode, setMode] = useState(() => homepageAnnouncementMode(BOWL_CANCELLATION, initialNow));

  useEffect(() => {
    const expires = Date.parse(BOWL_CANCELLATION.endsAt);
    const fullEnd = Math.min(expires, Date.parse(BOWL_CANCELLATION.startsAt) + HOMEPAGE_FULL_SIZE_MS);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      clearTimeout(timer);
      const now = Date.now();
      setMode(homepageAnnouncementMode(BOWL_CANCELLATION, now));
      const remaining = (now < fullEnd ? fullEnd : expires) - now;
      if (remaining > 0) timer = setTimeout(update, remaining + 20);
    };
    update();
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  if (mode === "hidden") return null;
  if (mode === "compact") return (
    <aside className="border-b border-[#ffb2a8] bg-[#fff4f0] text-[#30141b]">
      <Link href={BOWL_CANCELLATION.path} className="mx-auto flex min-h-11 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm font-bold sm:px-6 lg:px-8">
        {BOWL_CANCELLATION.headline} <span className="inline-flex items-center gap-1 underline">View details <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
      </Link>
    </aside>
  );

  return (
    <section id="bowl-parade-cancellation" aria-labelledby="bowl-parade-cancellation-heading" className="border-b border-[#ffb2a8] bg-[#fff4f0] text-[#30141b]">
      <div className="mx-auto flex max-w-7xl items-start gap-3 px-4 py-4 sm:items-center sm:gap-5 sm:px-6 lg:px-8">
        <Image src={BOWL_CANCELLATION.logoPath} width={96} height={88} alt="68 Ventures Bowl logo" className="mt-1 h-auto w-16 shrink-0 object-contain sm:mt-0 sm:w-24" />
        <div className="min-w-0 flex-1">
          <p className="inline-flex rounded-full bg-[#9f1239] px-2.5 py-1 text-[0.65rem] font-black uppercase tracking-wider text-white">Parade cancellation</p>
          <h2 id="bowl-parade-cancellation-heading" className="mt-1.5 text-lg font-black leading-tight sm:text-2xl">{BOWL_CANCELLATION.headline}</h2>
          <p className="mt-1 text-sm font-bold leading-5">{BOWL_CANCELLATION.eventTitle} · Tuesday, December 22, 2026</p>
          <p className="mt-1 text-sm leading-5 text-[#5c2837]">The downtown Mobile parade will not take place due to forecasted inclement weather. The December 26 bowl game remains scheduled.</p>
          <Link href={BOWL_CANCELLATION.path} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#9f1239] px-3 py-2 text-sm font-black text-white hover:bg-[#881337] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9f1239]">
            View parade cancellation details <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
