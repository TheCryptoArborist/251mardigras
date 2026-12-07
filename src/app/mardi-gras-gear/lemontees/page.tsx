import Image from "next/image";
import Link from "next/link";
import { breadcrumbJsonLd, createPageMetadata, jsonLdScript } from "@/lib/seo";
import { LemonteesCatalogs } from "./LemonteesCatalogs";

const storefrontPath = "/mardi-gras-gear/lemontees";
export const metadata = createPageMetadata({
  title: "Lemon T’s Storefront",
  description: "Shop Lemon T’s Our Trees Grow Beads collection and online store through the MG251 Mardi Gras Gear guide.",
  path: storefrontPath
});

export default function LemonteesPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Mardi Gras Gear", path: "/mardi-gras-gear" },
        { name: "Lemon T’s", path: storefrontPath }
      ]))} />

      <nav aria-label="Breadcrumb">
        <Link href="/mardi-gras-gear" className="inline-flex min-h-11 items-center font-bold text-parade-purple underline underline-offset-4 hover:text-parade-purpleDark">
          Back to Mardi Gras Gear
        </Link>
      </nav>

      <header className="rounded-[1.6rem] border border-parade-gold/45 bg-gradient-to-br from-white via-parade-cream to-parade-purpleMist p-5 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <Image src="/images/food-stops/lemon-ts.jpg" alt="" width={96} height={96} className="h-20 w-20 rounded-2xl border border-parade-gold/40 bg-white object-contain p-2 sm:h-24 sm:w-24" />
          <div>
            <p className="text-sm font-black uppercase tracking-widest text-parade-purple">Mardi Gras Gear</p>
            <h1 className="text-4xl font-black text-parade-purpleDark sm:text-5xl">Lemon T’s</h1>
          </div>
        </div>
        <p className="mt-5 max-w-2xl text-base leading-7 text-parade-muted">
          Shop Lemon T’s shirts, hats, and Mardi Gras designs. Lemon T’s handles orders and fulfillment. Payment details are entered in its Jotform checkout and are not collected by MG251.
        </p>
      </header>

      <LemonteesCatalogs />
    </div>
  );
}
