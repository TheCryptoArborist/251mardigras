import Image from "next/image";
import Link from "next/link";
import { breadcrumbJsonLd, createPageMetadata, jsonLdScript } from "@/lib/seo";
import { LemonteesForm } from "./LemonteesForm";

const storefrontPath = "/mardi-gras-gear/lemontees";
const shops = [
  {
    id: "tree-collection",
    title: "Our Trees Grow Beads",
    description: "Shop the signature collection of tees, polos, sweatshirts, hats, and stickers.",
    formId: "241085052893155"
  },
  {
    id: "online-shop",
    title: "Lemon T’s Online Shop",
    description: "Browse the wider selection of Mobile-themed and seasonal shirts, hats, and more.",
    formId: "230194498187164"
  }
];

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

      <header id="storefront" className="scroll-mt-28 rounded-[1.6rem] border border-parade-gold/45 bg-gradient-to-br from-white via-parade-cream to-parade-purpleMist p-5 shadow-card sm:p-8">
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
        <nav aria-label="Lemon T’s collections" className="mt-5 flex flex-wrap gap-3">
          {shops.map(({ id, title }) => (
            <a key={id} href={`#${id}`} className="inline-flex min-h-11 items-center rounded-full bg-parade-purple px-4 py-2 font-bold text-white hover:bg-parade-purpleDark">
              {title}
            </a>
          ))}
        </nav>
        <a href="https://www.lemon-ts.com/" className="mt-3 inline-flex min-h-11 items-center font-bold text-parade-purple underline underline-offset-4">
          Visit Lemon T’s website
        </a>
      </header>

      {shops.map(({ id, title, description, formId }) => (
        <section key={id} id={id} aria-labelledby={`${id}-title`} className="min-w-0 scroll-mt-28 overflow-hidden rounded-[1.6rem] border border-parade-gold/40 bg-white shadow-card">
          <div className="border-b border-parade-gold/35 bg-parade-goldSoft p-4 sm:p-6">
            <h2 id={`${id}-title`} className="text-2xl font-black text-parade-purpleDark">{title}</h2>
            <p className="mt-2 text-base leading-6 text-parade-muted">{description}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-5">
              <a href={`https://pci.jotform.com/form/${formId}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-bold text-parade-purple underline underline-offset-4">
                Open this shop in a new tab
              </a>
              <a href="#storefront" className="inline-flex min-h-11 items-center font-bold text-parade-purple underline underline-offset-4">Back to collections</a>
            </div>
          </div>
          <LemonteesForm formId={formId} title={title} />
        </section>
      ))}
    </div>
  );
}
