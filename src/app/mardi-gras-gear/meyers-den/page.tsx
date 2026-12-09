import Image from "next/image";
import Link from "next/link";
import { breadcrumbJsonLd, createPageMetadata, jsonLdScript } from "@/lib/seo";

const path = "/mardi-gras-gear/meyers-den";
const shopUrl = "https://www.etsy.com/shop/MeyersDen";
const images = "/images/mardi-gras-gear/meyers-den";
const featured = [
  {
    title: "Black feathered top hat",
    description: "A faux-leather top hat with a wired brim and a removable feather clip.",
    alt: "Black top hat decorated with blue, white, and peacock feathers",
    image: "black-top-hat.webp",
    listing: "1880314589/black-top-hat-faux-leather-foam-wire"
  },
  {
    title: "Gold-trimmed tricorn",
    description: "A pirate-style tricorn with gold trim, dragon pendants, and a removable plume.",
    alt: "Black tricorn pirate hat with gold trim and a feather plume",
    image: "tricorn.webp",
    listing: "1866261396/tricorn-piratebuccaneer-hat-faux-leather"
  },
  {
    title: "Red and black steampunk mini hat",
    description: "A small statement hat with feathers, red lace, and decorative charms.",
    alt: "Red and black steampunk mini hat with feathers and metal charms",
    image: "mini-hat.webp",
    listing: "1866774202/steampunk-red-black-mini-courtier-hat"
  }
];

export const metadata = createPageMetadata({
  title: "Meyer’s Den Costume Hats & Plumes",
  description: "Browse featured costume hats and feather accents from Meyer’s Den in the MG251 Mardi Gras Gear guide.",
  path
});

export default function MeyersDenPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Mardi Gras Gear", path: "/mardi-gras-gear" },
        { name: "Meyer’s Den", path }
      ]))} />
      <nav aria-label="Breadcrumb">
        <Link href="/mardi-gras-gear" className="inline-flex min-h-11 items-center font-bold text-parade-purple underline underline-offset-4 hover:text-parade-purpleDark">
          Back to Mardi Gras Gear
        </Link>
      </nav>

      <header className="rounded-[1.6rem] border border-parade-gold/45 bg-gradient-to-br from-white via-parade-cream to-parade-purpleMist p-5 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <Image src={`${images}/logo.webp`} alt="" width={96} height={96} className="h-20 w-20 rounded-2xl border border-parade-gold/40 bg-white object-contain p-2 sm:h-24 sm:w-24" />
          <div>
            <p className="text-sm font-black uppercase tracking-widest text-parade-purple">Mardi Gras Gear</p>
            <h1 className="text-4xl font-black text-parade-purpleDark sm:text-5xl">Meyer’s Den</h1>
          </div>
        </div>
        <p className="mt-5 max-w-2xl text-base leading-7 text-parade-muted">
          Browse costume hats and feathered accents for your Carnival look, from pirate tricorns to steampunk top hats. Meyer’s Den handles purchases and fulfillment through Etsy.
        </p>
      </header>

      <section aria-labelledby="featured-hats" className="space-y-4">
        <h2 id="featured-hats" className="text-2xl font-black text-parade-purpleDark">Featured hats</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((item) => (
            <article key={item.listing} className="flex min-w-0 flex-col overflow-hidden rounded-[1.6rem] border border-parade-gold/40 bg-white shadow-card">
              <Image src={`${images}/${item.image}`} alt={item.alt} width={600} height={600}
                sizes="(min-width: 1024px) 350px, (min-width: 640px) 50vw, 100vw"
                className="aspect-square w-full border-b border-parade-gold/35 bg-parade-cream object-contain" />
              <div className="flex flex-1 flex-col items-start gap-3 p-5">
                <h3 className="text-xl font-black text-parade-purpleDark">{item.title}</h3>
                <p className="flex-1 leading-6 text-parade-muted">{item.description}</p>
                <a href={`https://www.etsy.com/listing/${item.listing}`} target="_blank" rel="noreferrer"
                  aria-label={`View ${item.title} on Etsy (opens in a new tab)`}
                  className="inline-flex min-h-11 items-center font-bold text-parade-purple underline underline-offset-4">
                  View on Etsy
                </a>
              </div>
            </article>
          ))}
        </div>
        <p className="text-sm leading-6 text-parade-muted">Check each Etsy listing for current prices, options, and availability.</p>
        <a href={shopUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-full bg-parade-purple px-5 py-2 font-bold text-white hover:bg-parade-purpleDark">
          Shop Meyer’s Den on Etsy
        </a>
      </section>
    </div>
  );
}
