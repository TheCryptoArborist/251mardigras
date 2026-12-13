import type { Metadata } from "next";
import { ScheduleRouteViewer } from "@/components/ScheduleRouteViewer";
import { getLocationSchedule, getParadeGraphicTitle, isCityOnly, readParadeLocations, scheduleLocationPath } from "@/lib/regional-parade-schedule";
import { absoluteUrl, createPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ locations?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const ids = readParadeLocations((await searchParams).locations);
  const city = isCityOnly(ids);
  const path = scheduleLocationPath(ids);
  const selectionQuery = path.split("?")[1];
  const image = absoluteUrl(`/schedule/opengraph-image?v=2${selectionQuery ? `&${selectionQuery}` : ""}`);
  const title = getLocationSchedule(ids).title;
  const graphicTitle = getParadeGraphicTitle(ids);
  const metadata = createPageMetadata({
    title,
    description: city
      ? "Browse the City of Mobile Mardi Gras parade dates, start times and route maps on MG251."
      : "Browse 2027 Mardi Gras parades by location in Mobile and Baldwin counties, with date, start time and route information on MG251.",
    path,
    image,
    imageAlt: graphicTitle,
    noIndex: !city,
  });
  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, images: [{ url: image, width: 1200, height: 630, type: "image/png", alt: graphicTitle }] },
  };
}

export default async function SchedulePage({ searchParams }: Props) {
  const locationIds = readParadeLocations((await searchParams).locations);
  const path = scheduleLocationPath(locationIds);
  return <ScheduleRouteViewer key={path} schedule={getLocationSchedule(locationIds)} locationIds={locationIds} scheduleUrl={absoluteUrl(path)} />;
}
