"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ALL_PARADE_LOCATIONS, isCityOnly, paradeLocationName, scheduleLocationPath, type ParadeLocationId,
} from "@/lib/regional-parade-schedule";

const quickLocations: ParadeLocationId[] = ["mobile", "dauphin-island", "saraland", "daphne", "fairhope", "gulf-shores", "orange-beach"];
const locationOrder = [...quickLocations, ...ALL_PARADE_LOCATIONS.filter((id) => !quickLocations.includes(id))];

export function ParadeLocationFilter({ ids }: { ids: ParadeLocationId[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [showAllButtons, setShowAllButtons] = useState(false);
  const all = ids.length === ALL_PARADE_LOCATIONS.length;
  const pill = "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-parade-goldBright";
  const selected = " border-parade-goldBright bg-parade-purpleDeep text-parade-goldSoft";
  const neutral = " border-white/30 bg-white/5 text-white hover:border-parade-goldBright hover:bg-white/10";

  function update(next: ParadeLocationId[]) {
    if (pending) return;
    const ordered = ALL_PARADE_LOCATIONS.filter((id) => next.includes(id));
    startTransition(() => router.push(scheduleLocationPath(ordered.length ? ordered : ["mobile"]), { scroll: false }));
  }

  function toggle(id: ParadeLocationId) {
    if (isCityOnly(ids)) {
      if (id !== "mobile") update([id]);
      return;
    }
    update(ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
  }

  return (
    <section aria-labelledby="schedule-locations-heading" className="min-w-0">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-2">
        <h2 id="schedule-locations-heading" className="text-sm font-bold text-parade-goldSoft">Parade locations</h2>
        <div className="flex shrink-0 items-center gap-3">
          {!isCityOnly(ids) && (
            <button type="button" onClick={() => update(["mobile"])} aria-disabled={pending} className="min-h-11 text-sm font-semibold text-parade-goldSoft underline underline-offset-2">City only</button>
          )}
          <button type="button" onClick={() => update(ALL_PARADE_LOCATIONS)} aria-pressed={all} aria-disabled={pending || all} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-parade-goldSoft underline underline-offset-2">
            {all && <Check className="h-4 w-4" aria-hidden="true" />} Select all
          </button>
        </div>
      </div>
      <div
        id="schedule-location-buttons"
        className={`flex gap-2 px-1 pb-1 pt-1 ${showAllButtons ? "flex-wrap" : "overflow-x-auto sm:flex-wrap sm:overflow-visible"}`}
        aria-busy={pending}
        role="group"
        aria-label="Filter by location"
      >
        {locationOrder.map((id) => {
          const active = ids.includes(id);
          return (
            <button key={id} type="button" aria-pressed={active} aria-disabled={pending} className={pill + (active ? selected : neutral)} onClick={() => toggle(id)}>
              {active && <Check className="h-4 w-4" aria-hidden="true" />}
              {paradeLocationName(id)}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        aria-expanded={showAllButtons}
        aria-controls="schedule-location-buttons"
        className="mt-0.5 inline-flex min-h-9 items-center px-1 text-sm font-semibold text-parade-goldSoft underline underline-offset-2 sm:hidden"
        onClick={() => setShowAllButtons(!showAllButtons)}
      >
        {showAllButtons ? "Show fewer location buttons" : `Show all ${ALL_PARADE_LOCATIONS.length} locations`}
      </button>
    </section>
  );
}
