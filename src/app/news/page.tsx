import Link from "next/link";
import { CalendarDays, MapPinned } from "lucide-react";
import { FacebookTimeline } from "@/components/FacebookTimeline";
import { FacebookNewsButton, SocialLinksStrip } from "@/components/NewsLinks";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Mobile Mardi Gras News & Updates",
  path: "/news",
  description: "Read Mobile Mardi Gras news on Facebook and find parade photos, interviews, short videos and full replays from MG251."
});

export default function NewsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-parade-purpleDeep via-parade-purpleDark to-parade-purple">
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-12">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-parade-goldBright">Mobile, Alabama</p>
        <h1 className="mt-2 text-4xl font-black tracking-tight text-white sm:text-5xl">Mardi Gras News &amp; Updates</h1>
        <p className="mt-4 max-w-2xl text-lg leading-7 text-purple-100">Our latest articles, interviews and updates from the parade route go straight to Facebook. Read them here or join the conversation on our page.</p>
        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
          <section aria-label="Facebook coverage" className="min-w-0 rounded-3xl border-t-4 border-parade-goldBright bg-white px-4 py-5 sm:p-6">
            <div className="mx-auto mb-4 max-w-[500px]"><FacebookNewsButton /></div>
            <FacebookTimeline expanded />
          </section>
          <div className="min-w-0 space-y-5">
            <div className="rounded-3xl bg-[#fffaf0] p-4 sm:p-6"><SocialLinksStrip light /></div>
            <nav aria-label="Plan your visit" className="flex flex-wrap gap-5 font-bold text-parade-goldBright">
              <Link className="flex min-h-11 items-center gap-2 hover:underline" href="/schedule"><MapPinned aria-hidden="true" size={20} /> Parade schedule</Link>
              <Link className="flex min-h-11 items-center gap-2 hover:underline" href="/events"><CalendarDays aria-hidden="true" size={20} /> Community events</Link>
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}
