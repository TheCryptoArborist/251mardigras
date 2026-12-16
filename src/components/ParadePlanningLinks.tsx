import Link from "next/link";
import { Car, CloudSun, MapPinned, PlayCircle } from "lucide-react";
import { paradeRoutePdf } from "@/lib/parade-day-discovery";

const action = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-parade-gold/45 bg-white/10 px-2.5 py-2 text-center text-sm font-bold leading-tight text-white hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-parade-goldBright";

export function ParadePlanningLinks({ route, routeInfo, compact = false }: { route?: string; routeInfo?: string; compact?: boolean }) {
  const pdf = route ? paradeRoutePdf(route) : null;
  return (
    <nav aria-label="Parade-day shortcuts" className={`grid grid-cols-2 gap-2 ${compact ? "" : "sm:grid-cols-4"}`}>
      {pdf ? <a className={action} href={pdf}><MapPinned className="h-4 w-4 shrink-0" aria-hidden="true" /> {route} map</a>
        : <Link className={action} href={routeInfo ?? "/schedule#all-route-maps"}><MapPinned className="h-4 w-4 shrink-0" aria-hidden="true" /> {routeInfo ? "Route information" : "Route maps"}</Link>}
      <Link className={action} href="/parking-access"><Car className="h-4 w-4 shrink-0" aria-hidden="true" /> Parking &amp; access</Link>
      <Link className={action} href="/weather"><CloudSun className="h-4 w-4 shrink-0" aria-hidden="true" /> Weather</Link>
      <Link className={action} href="/watch"><PlayCircle className="h-4 w-4 shrink-0" aria-hidden="true" /> Watch coverage</Link>
    </nav>
  );
}
