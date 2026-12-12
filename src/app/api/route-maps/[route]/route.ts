import { NextResponse } from "next/server";

import cityRouteMapItems from "../../../../../data/city-route-map-items.json";

const CITY_ROUTE_MAP_ITEMS: Record<string, string> = cityRouteMapItems;

type RouteMapRequestProps = {
  params: Promise<{ route: string }>;
};

export async function GET(_request: Request, { params }: RouteMapRequestProps) {
  const { route } = await params;
  const routeKey = route.toLowerCase();
  const itemId = CITY_ROUTE_MAP_ITEMS[routeKey];

  if (!itemId) {
    return NextResponse.json({ error: "Route map not found" }, { status: 404 });
  }

  const response = await fetch(`https://www.arcgis.com/sharing/rest/content/items/${itemId}/data`, {
    next: { revalidate: 86400 }
  });

  if (!response.ok) {
    return NextResponse.json({ error: "City route map is temporarily unavailable" }, { status: 502 });
  }

  return new NextResponse(response.body, {
    headers: {
      "Content-Type": response.headers.get("content-type") ?? "application/pdf",
      "Content-Disposition": `inline; filename=mobile-mardi-gras-route-${routeKey.toUpperCase()}.pdf`,
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
