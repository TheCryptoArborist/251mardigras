import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getCommunityEventBySlug, fullEventLocation, communityEventSummary, hasCommunityEventEnded } from "@/lib/community-events";
import { absoluteUrl, breadcrumbJsonLd, createPageMetadata, jsonLdScript } from "@/lib/seo";
import { buildCommunityEventCardUrl, EVENT_CARD_SIZES } from "@/lib/community-event-share";
import { BOWL_CANCELLATION } from "@/lib/homepage-cancellation-notice";

export const revalidate = 300;

type EventLayoutProps = {
  children: ReactNode;
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const event = getCommunityEventBySlug(slug);

  if (!event) {
    return createPageMetadata({
      title: "Community Event",
      description: "Mobile Mardi Gras community event details.",
      path: `/events/${slug}`,
      noIndex: true
    });
  }

  const image = absoluteUrl(buildCommunityEventCardUrl(event, "preview"));
  const bowlCanceled = event.slug === BOWL_CANCELLATION.slug && event.eventStatus === "cancelled";
  const imageAlt = bowlCanceled ? `${BOWL_CANCELLATION.eventTitle} canceled by the 68 Ventures Bowl` : `${event.title}, hosted by ${event.organization}. Event details on MG251.`;
  const metadata = createPageMetadata({
    title: bowlCanceled ? BOWL_CANCELLATION.seoTitle : event.title,
    description: bowlCanceled ? BOWL_CANCELLATION.seoDescription : communityEventSummary(event),
    path: `/events/${event.slug}`,
    image,
    imageAlt
  });
  return {
    ...metadata,
    ...(bowlCanceled ? { title: { absolute: BOWL_CANCELLATION.seoTitle } } : {}),
    openGraph: {
      ...metadata.openGraph,
      images: [{ url: image, ...EVENT_CARD_SIZES.preview, type: "image/png", alt: imageAlt }]
    }
  };
}

export default async function EventLayout({ children, params }: EventLayoutProps) {
  const { slug } = await params;
  const event = getCommunityEventBySlug(slug);

  if (!event) {
    return children;
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdScript([
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Events", path: "/events" },
            { name: event.title, path: `/events/${event.slug}` }
          ]),
          communityEventJsonLd(event)
        ])}
      />
      {children}
    </>
  );
}

type ApprovedEvent = NonNullable<ReturnType<typeof getCommunityEventBySlug>>;

function communityEventJsonLd(event: ApprovedEvent) {
  const cityStateZip = parseCityStateZip(event.cityStateZip);
  const image = [absoluteUrl(event.flyerUrl ?? event.eventArtworkUrl ?? buildCommunityEventCardUrl(event, "preview"))];

  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description,
    url: absoluteUrl(`/events/${event.slug}`),
    startDate: event.startDateTime,
    endDate: event.endTimeUnconfirmed ? undefined : event.endDateTime,
    eventStatus: event.eventStatus === "cancelled" ? "https://schema.org/EventCancelled"
      : event.eventStatus === "postponed" ? "https://schema.org/EventPostponed" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    image,
    location: {
      "@type": "Place",
      name: event.venueName,
      address: {
        "@type": "PostalAddress",
        streetAddress: event.venueAddress,
        addressLocality: cityStateZip.city,
        addressRegion: cityStateZip.region,
        postalCode: cityStateZip.postalCode,
        addressCountry: "US"
      }
    },
    organizer: {
      "@type": "Organization",
      name: event.organization
    },
    offers: event.ticketUrl && /^https?:\/\//i.test(event.ticketUrl) && !hasCommunityEventEnded(event)
      && event.eventStatus !== "cancelled" && event.eventStatus !== "postponed"
      ? {
          "@type": "Offer",
          url: event.ticketUrl,
          ...(event.eventStatus === "sold-out" ? { availability: "https://schema.org/SoldOut" } : {})
        }
      : undefined,
    about: "Mobile Mardi Gras community event",
    inLanguage: "en-US",
    locationName: fullEventLocation(event)
  };
}

function parseCityStateZip(value: string) {
  const normalized = value.trim();
  const match = normalized.match(/^(.+?),\s*([A-Z]{2})\s+(\d{5})(?:-\d{4})?$/);

  return {
    city: match?.[1] ?? "Mobile",
    region: match?.[2] ?? "AL",
    postalCode: match?.[3]
  };
}
