import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { createPageMetadata } from "@/lib/seo";
import { MLK_CONSTRUCTION } from "@/lib/mlk-construction-notice";

export const metadata = createPageMetadata({
  title: "MLK Avenue construction and 2027 Mardi Gras parade access",
  description: MLK_CONSTRUCTION.summary,
  path: MLK_CONSTRUCTION.path
});

export default function MlkConstructionPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-4 px-4 py-8 sm:px-6">
      <Link href="/parking-access" className="inline-flex min-h-11 items-center text-sm font-bold text-parade-purpleDark underline underline-offset-4">Back to Parking &amp; Access</Link>
      <section id="mlk-construction-announcement" aria-labelledby="mlk-construction-heading" className="scroll-mt-24 rounded-2xl border border-parade-gold/45 bg-parade-purpleDeep p-4 shadow-civic sm:p-6">
          <p className="text-xs font-black uppercase tracking-wide text-parade-goldBright">City of Mobile announcement · December 21, 2026</p>
          <h1 id="mlk-construction-heading" className="mt-2 text-xl font-black leading-tight text-white sm:text-2xl">MLK construction to pause for Lundi Gras and Mardi Gras Day parades</h1>
          <p className="mt-3 text-sm leading-6 text-purple-100 sm:text-base">The City of Mobile announced that construction along Dr. Martin Luther King Jr. Avenue will not disrupt Mardi Gras parades using the roadway. The construction site will be temporarily demobilized and stabilized before Monday, February 8, 2027. Both Route D on Lundi Gras and Route B on Mardi Gras Day use MLK Avenue.</p>
          <h3 className="mt-4 text-base font-black text-parade-goldBright">How the City will prepare the roadway and viewing areas</h3>
          <p className="mt-1 text-sm leading-6 text-purple-100">Preparations begin in late January and will be completed before the February 8 parades to maintain safe pedestrian access and near-normal viewing conditions.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-purple-100">
            <li>Temporary asphalt paving where needed</li>
            <li>Installation of sod in disturbed areas</li>
            <li>Placement of rock or gravel in designated areas</li>
            <li>Temporary roadway striping</li>
            <li>General site stabilization and cleanup</li>
            <li>Placement of orange construction barrels along the roadway and outside parade barricades to preserve pedestrian and barricade access</li>
          </ul>
          <p className="mt-3 text-sm leading-6 text-purple-100">The Mardi Gras break was included in the original construction schedule, and the project remains on track for anticipated completion in August 2027.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-parade-gold/35 bg-white/5 p-3">
              <h3 className="font-black text-parade-goldBright">Lundi Gras · February 8 · Route D</h3>
              <ul className="mt-1 space-y-1 text-sm leading-6 text-purple-100">
                <li>2:00 PM · MLK Business &amp; Civic Organization Parade</li>
                <li>2:30 PM · MLK Monday Mystics</li>
                <li>3:00 PM · Northside Merchants</li>
              </ul>
            </div>
            <div className="rounded-xl border border-parade-gold/35 bg-white/5 p-3">
              <h3 className="font-black text-parade-goldBright">Mardi Gras Day · February 9 · Route B</h3>
              <p className="mt-1 text-sm leading-6 text-purple-100">2:00 PM · MAMGA Mammoth Parade</p>
            </div>
          </div>
          <p className="mt-2 text-sm font-bold leading-6 text-parade-goldSoft">No parade time or route changes were announced.</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-bold">
            <Link href="/schedule#2027-02-08" className="inline-flex min-h-11 items-center gap-2 text-parade-goldBright underline underline-offset-4">View February 8 parade listings <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            <Link href="/schedule#2027-02-09" className="inline-flex min-h-11 items-center gap-2 text-parade-goldBright underline underline-offset-4">View February 9 parade listings <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            <a href="https://www.cityofmobile.gov/mardigras/" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-white underline underline-offset-4">Official City Mardi Gras dashboard <ExternalLink className="h-4 w-4" aria-hidden="true" /></a>
          </div>
        </section>
    </main>
  );
}
