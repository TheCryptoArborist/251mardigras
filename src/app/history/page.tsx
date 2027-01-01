import Link from "next/link";
import { createPageMetadata } from "@/lib/seo";
import { ArrowLeft, ExternalLink, Landmark } from "lucide-react";
import { MOBILE_CARNIVAL_MUSEUM_URL } from "@/lib/seed-data";

export const metadata = createPageMetadata({ title: "Mobile Mardi Gras history and traditions", path: "/history", description: "Trace Mobile Carnival from its French roots to mystic societies, Joe Cain Day, MAMGA royalty and MoonPie throws." });

export default function HistoryPage() {
  return (
    <div className="bg-gradient-to-br from-parade-purpleDeep via-parade-purpleDark to-parade-purple text-white">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-parade-gold/30 px-4 py-2 text-sm font-bold text-purple-100 transition hover:border-parade-goldBright hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-parade-goldBright"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          Home
        </Link>

        <article id="mobile-mardi-gras-history" className="scroll-mt-24 pb-4 pt-7 sm:pb-6 sm:pt-9">
          <header className="border-b border-parade-gold/25 pb-6 sm:pb-8">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-parade-goldBright">History & culture</p>
            <h1 className="mt-3 text-3xl font-black leading-tight tracking-tight text-white sm:text-5xl">
              Mobile Mardi Gras History
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-purple-100">
              Why does Mobile mourn Joe Cain, throw MoonPies and end Carnival with a chase around a broken column?
            </p>
          </header>

          <div className="max-w-3xl space-y-5 py-6 text-base leading-8 text-purple-100 sm:py-8 sm:text-lg [&_a]:text-parade-goldBright [&_a]:underline [&_h2]:text-2xl [&_h2]:font-black [&_h2]:text-white">
            <h2>Why is Mobile called the birthplace of American Mardi Gras?</h2>
            <p>Mobile traces its celebration to French settlers in 1703, long before the elaborate floats visitors see today. The <a href="https://mobilecarnivalmuseum.com/mardi-gras-information/">Mobile Carnival Museum</a> tells the story of those early observances. The organized parades took shape more than a century later.</p>
            <h2>What is a mystic society?</h2>
            <p>A mystic society is a social organization that may stage a parade, a masked ball or both. One of Mobile’s earliest groups, the <a href="https://mobilecarnivalmuseum.com/mystic-series/">Cowbellion de Rakin Society</a>, began on New Year’s Eve in 1830. The custom of parading eventually moved into Carnival season.</p>
            <p>At Government and Royal streets, a <a href="https://www.hmdb.org/m.asp?m=100842">historical marker</a> recalls the first Order of Myths parade. On February 25, 1868, four wagons depicting scenes from Thomas Moore’s <em>Lalla Rookh</em> set out with costumed riders on horseback.</p>
            <h2>Who was Joe Cain?</h2>
            <p><a href="https://encyclopediaofalabama.org/article/joe-cain/">Joe Cain</a> helped revive street celebrations after the Civil War. A century later, writer Julian Rayford helped bring Cain’s remains back to Mobile for reburial in Church Street Graveyard in 1966.</p>
            <p>On the Sunday before Fat Tuesday, the Merry Widows in their black veils turn mourning into Carnival theater. The People’s Parade gives ordinary Mobilians a place in the procession. See the <Link href="/mobile-mardi-gras/joe-cain-day">Joe Cain Day guide</Link>.</p>
            <h2>Who are King Elexis I and his queen?</h2>
            <p>The <a href="https://www.mamga.org/history.html">Mobile Area Mardi Gras Association</a> incorporated in 1938. Its royal court, coronation and Mammoth Parade carry on Black Carnival traditions in Mobile. King Elexis I is a title passed from one year’s monarch to the next.</p>
            <h2>Why do riders throw MoonPies?</h2>
            <p>A wrapped marshmallow sandwich is soft enough to catch and substantial enough to toss from a float. Stories about who threw the first one differ. <a href="https://www.uapress.ua.edu/blog/moon-pies-mardi-gras-in-mobile/">Food historian Emily Blejwas</a> traces the popular throw back to the 1960s.</p>
            <h2>How does Carnival end?</h2>
            <p>On <Link href="/mobile-mardi-gras/fat-tuesday">Fat Tuesday</Link> evening the Order of Myths rolls through downtown. Look for Folly chasing Death around a broken column, a signature scene of <a href="https://encyclopediaofalabama.org/article/mobiles-mardi-gras/">Mobile’s Mardi Gras</a>. For a place to watch, start with the <Link href="/mobile-mardi-gras">visitor guide</Link>.</p>
          </div>

          <section aria-labelledby="museum-heading" className="border-t border-parade-gold/25 pt-6 sm:pt-8">
            <div className="flex items-start gap-3 sm:gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-parade-gold/30 bg-parade-gold/10 text-parade-goldBright" aria-hidden="true">
                <Landmark className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <h2 id="museum-heading" className="text-xl font-bold leading-tight text-white sm:text-2xl">Explore the Mobile Carnival Museum</h2>
                <p className="mt-2 text-sm leading-7 text-purple-100 sm:text-base">
                  Discover Carnival costumes, artifacts, and the traditions behind the celebrations.
                </p>
              </div>
            </div>
            <a
              href={MOBILE_CARNIVAL_MUSEUM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-parade-goldBright px-5 py-3 text-sm font-bold text-parade-purpleDark transition hover:bg-parade-goldSoft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-parade-goldBright"
            >
              Visit the museum website
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </section>
        </article>
      </div>
    </div>
  );
}
