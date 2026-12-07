import Image from "next/image";
import { breadcrumbJsonLd, createPageMetadata, jsonLdScript } from "@/lib/seo";
import { PopsMidtownStore } from "./PopsMidtownStore";

const path = "/mardi-gras-gear/pops-midtown";

export const metadata = createPageMetadata({
  title: "Pop’s Midtown Storefront",
  description: "Browse Pop’s Midtown for beads, apparel, and parade supplies through the MG251 Mardi Gras Gear guide.",
  path
});

export default function PopsMidtownPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Mardi Gras Gear", path: "/mardi-gras-gear" },
        { name: "Pop’s Midtown", path }
      ]))} />

      <nav aria-label="Breadcrumb">
        {/* Reload the document to cleanly unload Ecwid’s checkout runtime. */}
        <a href="/mardi-gras-gear" className="inline-flex min-h-11 items-center font-bold text-parade-purple underline underline-offset-4 hover:text-parade-purpleDark">
          Back to Mardi Gras Gear
        </a>
      </nav>

      <header className="rounded-[1.6rem] border border-parade-gold/45 bg-gradient-to-br from-white via-parade-cream to-parade-purpleMist p-5 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <Image src="/images/food-stops/pops-midtown.jpg" alt="" width={96} height={96} className="h-20 w-20 rounded-2xl border border-parade-gold/40 bg-white object-contain p-2 sm:h-24 sm:w-24" />
          <div>
            <p className="text-sm font-black uppercase tracking-widest text-parade-purple">Mardi Gras Gear</p>
            <h1 className="text-4xl font-black text-parade-purpleDark sm:text-5xl">Pop’s Midtown</h1>
          </div>
        </div>
        <p className="mt-5 max-w-2xl text-base leading-7 text-parade-muted">
          Browse beads, apparel, parade supplies, and more from Pop’s Midtown. Pop’s Midtown handles orders and fulfillment.
        </p>
      </header>

      <section aria-label="Pop’s Midtown online shop" className="min-w-0 rounded-[1.6rem] border border-parade-gold/40 bg-white shadow-card">
        <div className="rounded-t-[1.6rem] border-b border-parade-gold/35 bg-parade-goldSoft px-4 py-1 sm:px-6">
          <a href="https://popsmidtown.com/mardi-gras" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium text-parade-purple underline underline-offset-4">
            Store not loading? Open in a new tab
          </a>
        </div>
        <PopsMidtownStore />
      </section>
    </div>
  );
}
