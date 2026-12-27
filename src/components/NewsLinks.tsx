import Link from "next/link";
import { ArrowUpRight, Newspaper } from "lucide-react";
import { FacebookTimeline } from "@/components/FacebookTimeline";
import { SocialBrandIcon } from "@/components/SocialBrandIcon";
import { FACEBOOK_PAGE, MG251_SOCIAL_LINKS, type SocialPlatform } from "@/lib/social-links";

const coverage: Record<SocialPlatform, string> = {
  Facebook: "News, interviews and community updates",
  Instagram: "Parade photos and behind-the-scenes Reels",
  TikTok: "Short clips, favorite throws and funny moments",
  YouTube: "Live coverage, interviews and full parade replays",
  X: "Quick updates from Mobile"
};

export function SocialLinksStrip({ light = false }: { light?: boolean }) {
  return (
    <nav data-social-section="channels" aria-label="Follow Mobile Mardi Gras" className="space-y-2">
      <h2 className={light ? "mb-4 text-2xl font-black text-parade-purpleDeep" : "text-lg font-black text-parade-goldBright"}>Follow Mobile Mardi Gras</h2>
      {MG251_SOCIAL_LINKS.map(link => (
        <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer"
          className={"flex items-center gap-3 rounded-2xl border p-3 transition focus-visible:outline-offset-4 " +
            (light ? "border-parade-purple/15 bg-white text-parade-purpleDeep hover:border-parade-purple hover:bg-purple-50" : "border-white/20 bg-white/10 text-white hover:bg-white/20")}>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-parade-purpleDeep text-white"><SocialBrandIcon platform={link.label} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-black">{link.action} on {link.label}</span>
            <span className={"block text-sm leading-5 " + (light ? "text-parade-muted" : "text-purple-100")}>{coverage[link.label]}</span>
          </span>
          <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" />
        </a>
      ))}
    </nav>
  );
}

export function FacebookNewsButton() {
  return (
    <a data-social-section="news-feature" href={FACEBOOK_PAGE} target="_blank" rel="noopener noreferrer"
      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1254b8] px-5 py-3 text-center text-sm font-black text-white shadow-sm hover:bg-[#0d3e8b] focus-visible:outline-offset-4">
      <SocialBrandIcon platform="Facebook" /> Read the latest on Facebook <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
    </a>
  );
}

export function HomeNews() {
  return (
    <section aria-labelledby="news-heading" className="overflow-hidden rounded-3xl border-t-4 border-parade-goldBright bg-[#fffaf0] px-5 py-4 text-parade-purpleDeep shadow-civic sm:px-7 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <h2 id="news-heading" className="flex items-center gap-3 text-2xl font-black"><Newspaper aria-hidden="true" className="shrink-0" />Mardi Gras News &amp; Updates</h2>
          <p className="mt-2 text-base leading-6">We publish our latest Mobile Mardi Gras stories, interviews and parade changes on Facebook.</p>
        </div>
        <FacebookNewsButton />
      </div>
      <div data-social-section="news-feature" className="mt-3 grid items-center border-t border-parade-purple/15 pt-1 sm:grid-cols-[1fr_auto]">
        <FacebookTimeline />
        <Link href="/news" className="inline-flex min-h-11 items-center text-sm font-bold text-parade-purple underline underline-offset-4 sm:col-start-2 sm:row-start-1">More news and social channels →</Link>
      </div>
    </section>
  );
}

export function CoverageLink({ society = false }: { society?: boolean }) {
  return (
    <a href={FACEBOOK_PAGE} target="_blank" rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-2 rounded-lg py-2 text-sm font-bold text-parade-goldBright underline underline-offset-4 hover:text-white focus-visible:outline-offset-2">
      <SocialBrandIcon platform="Facebook" />
      {society ? "See our society stories and photos on Facebook" : "Check Facebook for last-minute parade updates"}
      <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
    </a>
  );
}
