import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { COMMUNITY_EVENT_SUBMISSION_FORM_URL } from "@/lib/community-events";
import { CommunityEventForm } from "./CommunityEventForm";

export const dynamic = "force-dynamic";

export default function SubmitEventPage() {
  return (
    <div className="bg-parade-purpleMist">
      <section className="border-b-4 border-parade-gold bg-gradient-to-br from-[#24103D] to-[#3B1D5A] text-white">
        <div className="mx-auto grid max-w-5xl items-center gap-5 px-5 py-8 sm:grid-cols-[1fr_auto] sm:gap-10 sm:px-8 sm:py-12">
          <Image
            src="/images/mardi-gras-mobile-logo.png"
            alt="Mardi Gras Mobile, Alabama"
            width={144}
            height={144}
            className="mx-auto h-28 w-28 object-contain sm:order-last sm:h-36 sm:w-36"
            priority
          />
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-parade-goldBright">MG251 Community Calendar</p>
            <h1 className="mt-2 text-3xl font-black leading-tight sm:text-5xl">Submit a Community Mardi Gras Event</h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-[#FBF7FF] sm:text-lg">
              Hosting a Carnival event in the Mobile area? Send us the details and we’ll review it for the community calendar.
            </p>
            <Link href="/events" className="mt-4 inline-flex min-h-11 items-center gap-2 font-bold text-parade-goldBright underline underline-offset-4">
              View Events Calendar <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="event-form-heading" className="mx-auto max-w-5xl px-3 py-6 sm:px-8 sm:py-9">
        <div className="mb-4 flex flex-col gap-3 px-2 sm:flex-row sm:items-start sm:justify-between sm:px-0">
          <div>
            <h2 id="event-form-heading" className="text-2xl font-black text-parade-purpleDark">Event submission form</h2>
            <p className="mt-1 max-w-xl text-base leading-6 text-parade-muted">
              Have your event date, time, venue, and organizer contact handy. A flyer is optional. Submissions are reviewed before they appear on the calendar.
            </p>
          </div>
          <a href={COMMUNITY_EVENT_SUBMISSION_FORM_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full border border-parade-line bg-white px-4 text-sm font-bold text-parade-purple hover:bg-parade-purpleSoft">
            Open form in a new tab <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <CommunityEventForm />
      </section>
    </div>
  );
}
