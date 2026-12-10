import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Etruscans2028Countdowns } from "@/components/Etruscans2028Countdowns";
import { ETRUSCANS_BALL_COUNTDOWN } from "@/lib/countdown-share";
import { ETRUSCANS_2028_PATH } from "@/lib/etruscans-2028";
import { createPageMetadata } from "@/lib/seo";
import styles from "./countdown.module.css";

export const metadata = createPageMetadata({
  title: "77th Etruscans Ball Countdown | 2028",
  description: "Count down to the 77th Etruscans Mystic Society Ball on January 29, 2028 and the theme reveal on April 8, 2027. Both countdowns are in Central Time.",
  path: ETRUSCANS_2028_PATH
});

export default function Etruscans2028BallCountdownPage() {
  return (
    <section className={`${styles.page} relative isolate overflow-hidden bg-gradient-to-br from-parade-purpleDeep via-parade-purpleDark to-parade-purple text-white`}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 -z-10 h-96 w-96 rounded-full bg-parade-gold/15 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 -z-10 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-4 sm:px-8 sm:pb-20 sm:pt-6">
        <Link href={ETRUSCANS_BALL_COUNTDOWN.path} className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-purple-100 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-parade-goldBright">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> The Etruscans
        </Link>
        <div className="mx-auto mb-7 mt-4 max-w-3xl text-center sm:mb-10 sm:mt-6">
          <Image src={ETRUSCANS_BALL_COUNTDOWN.logoPath} alt={ETRUSCANS_BALL_COUNTDOWN.logoAlt} width={72} height={72} priority unoptimized className="mx-auto h-14 w-14 rounded-full border border-parade-goldBright bg-parade-cream p-1.5 shadow-lg sm:h-[72px] sm:w-[72px] sm:p-2" />
          <p className="mt-4 text-[0.65rem] font-black uppercase tracking-[0.22em] text-parade-goldBright sm:text-xs">The Etruscans Mystic Society</p>
          <h1 className="mt-2 font-serif text-[clamp(2.35rem,7vw,4.6rem)] font-normal leading-none tracking-tight text-white">2028 Ball Countdown</h1>
        </div>
        <Etruscans2028Countdowns />
      </div>
    </section>
  );
}
