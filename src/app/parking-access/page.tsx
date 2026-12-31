import Image from "next/image";
import Link from "next/link";
import { Accessibility, Car, ExternalLink, Mail, MapPinned, MessageSquare, Phone, TrafficCone } from "lucide-react";
import { CategoryResourcePage } from "@/components/CategoryResourcePage";
import { MlkConstructionAdvisory } from "@/components/MlkConstructionAdvisory";
import { ParkingMapEmbed } from "@/components/ParkingMapEmbed";
import { getResources } from "@/lib/data-access";

export const dynamic = "force-dynamic";

const MOB_CITY_RIDES_LOGO_PATH = "/images/parking-access/mob%20city%20rides.jpg";
const MOB_CITY_RIDES_PHONE_DISPLAY = "251-367-7433";
const MOB_CITY_RIDES_PHONE_LINK = "2513677433";
const MOB_CITY_RIDES_EMAIL = "mobcityrides@gmail.com";
const CITY_UPDATES_URL = "https://www.cityofmobile.gov/city-updates/";
const CITY_PARKING_URL = "https://www.cityofmobile.gov/mardi-gras-parade-parking/";
const POLICE_MARDI_GRAS_URL = "https://www.mobilepd.org/mardi-gras/";
const SNASY_MOBILE_URL = "https://snasy.vip/mobile/";
const CITY_HELP_URL = "https://www.cityofmobile.gov/services/311/";

export default async function ParkingAccessPage() {
  const resources = (await getResources()).filter((resource) =>
    ["Downtown Transportation", "Mobility-Friendly Access"].includes(resource.category)
  );

  return (
    <CategoryResourcePage
      eyebrow="Get downtown"
      title="Parking & Access"
      description="Plan your arrival in downtown Mobile. Check parade-day restrictions, accessible viewing options, and the general parking map."
      resources={resources}
      primaryHref="#parade-day-access"
      primaryAction="Check Parade-Day Access"
      resourceActionLabel="Open link"
      showHeroQuickView={false}
      contentWidth="wide"
    >
      <MlkConstructionAdvisory initialNow={Date.now()} />
      <ParadeDayAccess />
      <ParkingAccessMap />
      <FeaturedVendor />
    </CategoryResourcePage>
  );
}

function ParkingAccessMap() {
  return (
    <section id="general-parking-map" aria-labelledby="general-parking-map-title" className="scroll-mt-28 overflow-hidden rounded-[1.5rem] border border-parade-gold/35 bg-gradient-to-br from-parade-cream via-white to-parade-purpleMist shadow-card">
      <div className="p-5">
        <div className="flex gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-parade-purple text-parade-goldBright ring-1 ring-parade-gold/40">
            <MapPinned className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-[0.16em] text-parade-purple">General downtown map • City of Mobile</p>
            <h2 id="general-parking-map-title" className="mt-1 text-2xl font-black text-parade-purpleDark">Downtown parking at a glance</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-parade-muted">
              Search for an address, explore downtown parking, and find nearby street parking with the City of Mobile&apos;s interactive parking app.
            </p>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-parade-muted">
              This map shows general parking locations. It does not show live street closures or space availability.
            </p>
          </div>
        </div>
      </div>

      <ParkingMapEmbed />
    </section>
  );
}

const officialLinkClass = "inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-parade-purple/25 px-3 py-2 text-sm font-bold text-parade-purpleDark hover:bg-parade-purpleSoft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-parade-purple";

function OfficialLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={officialLinkClass}>
      <span>{children}</span>
      <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="shrink-0 rounded bg-parade-purpleSoft px-1.5 py-0.5 text-xs"><span className="sr-only">Opens in a </span>new tab</span>
    </a>
  );
}

function ParadeDayAccess() {
  return (
    <section id="parade-day-access" aria-labelledby="parade-day-access-title" className="scroll-mt-28 overflow-hidden rounded-[1.5rem] border border-parade-gold/40 bg-parade-cream shadow-card">
      <header className="bg-gradient-to-br from-parade-purpleDeep to-parade-purple px-5 py-5 text-white sm:px-7">
        <p className="text-xs font-black uppercase tracking-widest text-parade-goldBright">2027 Mobile Mardi Gras</p>
        <h2 id="parade-day-access-title" className="mt-1 text-2xl font-black sm:text-3xl">Parade-Day Access</h2>
        <p className="mt-2 max-w-2xl text-base leading-6 text-purple-100">Before you head downtown, check what applies to your parade date. Follow posted signs and police directions on the day.</p>
        <Link href="#general-parking-map" className="mt-2 inline-flex min-h-11 items-center gap-2 font-bold text-parade-goldBright underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-parade-goldBright">
          <MapPinned className="h-4 w-4 shrink-0" aria-hidden="true" /> Jump to the downtown parking map
        </Link>
      </header>

      <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
        <article id="snasy-beads-and-bowl" aria-labelledby="snasy-beads-and-bowl-title" className="scroll-mt-28 rounded-2xl border border-parade-gold/35 bg-white p-4 lg:col-span-2">
          <p className="inline-flex items-center gap-2 rounded-full bg-parade-goldSoft px-2.5 py-1 text-xs font-black text-parade-purpleDark"><Accessibility className="h-4 w-4" aria-hidden="true" /> Free accessibility support from SNASY</p>
          <h3 id="snasy-beads-and-bowl-title" className="mt-2 text-xl font-black text-parade-purpleDark">SNASY Beads &amp; Bowl · January 29–31, 2027</h3>
          <p className="mt-2 text-base leading-6 text-parade-muted">SNASY offers free accessibility support for families in downtown Mobile, including accessible family restrooms and an adult changing station. SNASY asks individuals with disabilities and their families to <strong>register before January 15, 2027</strong> for weekend support and free Senior Bowl game tickets. Registered families get priority for available accessible parking and parade viewing, but spaces are not guaranteed.</p>
          <p className="mt-2 text-sm leading-6 text-parade-muted">Check with SNASY for walk-up questions, game ticket details, final parking directions and station hours. For other parade dates, ask Mobile 311 or contact your venue about drop-off and step-free access.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <OfficialLink href={SNASY_MOBILE_URL}>SNASY details &amp; registration</OfficialLink>
            <OfficialLink href={CITY_HELP_URL}>Ask Mobile 311</OfficialLink>
          </div>
        </article>

        <article className="rounded-2xl border border-parade-gold/35 bg-white p-4">
          <h3 className="flex items-center gap-2 text-lg font-black text-parade-purpleDark"><TrafficCone className="h-5 w-5 shrink-0 text-parade-purple" aria-hidden="true" /> Street closures</h3>
          <p className="mt-2 text-sm leading-6 text-parade-muted">MG251 has not verified a street-by-street closure schedule for 2027. Check dated City and Mobile Police notices before leaving. The parade route map is not a closure map.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <OfficialLink href={CITY_UPDATES_URL}>City of Mobile updates</OfficialLink>
            <OfficialLink href={POLICE_MARDI_GRAS_URL}>Mobile Police Mardi Gras guidance</OfficialLink>
          </div>
        </article>

        <article className="rounded-2xl border border-parade-gold/35 bg-white p-4">
          <h3 className="flex items-center gap-2 text-lg font-black text-parade-purpleDark"><Car className="h-5 w-5 shrink-0 text-parade-purple" aria-hidden="true" /> Parking restrictions &amp; towing</h3>
          <p className="mt-2 text-sm leading-6 text-parade-muted">MG251 has not verified the 2027 tow-lot location, pickup hours, or fees. Older guides may differ. Check current instructions from the City or Mobile Police before going to an impound lot.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <OfficialLink href={CITY_PARKING_URL}>City parking &amp; towing information</OfficialLink>
            <OfficialLink href={POLICE_MARDI_GRAS_URL}>Mobile Police towing guidance</OfficialLink>
          </div>
        </article>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-parade-gold/30 px-5 py-3 text-sm text-parade-muted">
        <p>Sources checked <time dateTime="2026-12-13">December 13, 2026</time>.</p>
        <Link href="/schedule" className="inline-flex min-h-11 items-center gap-1.5 font-bold text-parade-purpleDark underline underline-offset-4">Parade schedule &amp; route maps</Link>
      </footer>
    </section>
  );
}

function FeaturedVendor() {
  return (
    <section className="relative overflow-hidden rounded-[1.5rem] border border-parade-gold/45 bg-gradient-to-br from-parade-purpleDeep via-parade-purpleDark to-parade-purple p-5 text-white shadow-card">
      <span className="pointer-events-none absolute right-[-4rem] top-[-4rem] h-32 w-32 rounded-full bg-parade-gold/25 blur-2xl" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-[-4rem] left-[-4rem] h-32 w-32 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />

      <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-start">
        <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-[1.35rem] border border-parade-gold/50 bg-white p-2 shadow-glow sm:h-28 sm:w-28">
          <Image
            src={MOB_CITY_RIDES_LOGO_PATH}
            alt="MOB City Rides logo"
            width={112}
            height={112}
            className="h-full w-full object-contain"
          />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-3xl font-black text-white">MOB City Rides</h2>
          <p className="mt-1 text-base font-black text-parade-goldBright">Golf Cart Shuttle</p>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-purple-100">
            Contact MOB City Rides by text or call at {MOB_CITY_RIDES_PHONE_DISPLAY} for current fares, service dates, pickup points, and availability. Ask the vendor directly about vehicle accessibility and accommodations before booking.
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a
              href={`tel:${MOB_CITY_RIDES_PHONE_LINK}`}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-parade-gold px-5 py-3 text-sm font-black text-parade-purpleDark shadow-glow transition hover:-translate-y-0.5 hover:bg-parade-goldBright"
            >
              Call
              <Phone className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={`sms:${MOB_CITY_RIDES_PHONE_LINK}`}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm font-black text-white transition hover:-translate-y-0.5 hover:bg-white/15"
            >
              Text
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={`mailto:${MOB_CITY_RIDES_EMAIL}`}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm font-black text-white transition hover:-translate-y-0.5 hover:bg-white/15"
            >
              Email
              <Mail className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
