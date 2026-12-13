import Link from "next/link";
import { ALL_PARADE_LOCATIONS, PARADE_AREAS, isCityOnly, paradeLocationName, type ParadeLocationId } from "@/lib/regional-parade-schedule";

export function ParadeLocationFilter({ ids }: { ids: ParadeLocationId[] }) {
  const all = ids.length === ALL_PARADE_LOCATIONS.length;
  const city = isCityOnly(ids);
  const pill = "inline-flex min-h-11 items-center justify-center rounded-full border border-parade-goldBright/65 px-4 py-2 text-sm font-bold";
  const selected = " bg-parade-goldBright text-parade-purpleDark";
  const unselected = " text-white hover:bg-white/10";
  return (
    <section aria-label="Parade locations" className="rounded-xl border border-parade-goldBright/35 bg-parade-purpleDeep/50 p-4">
      <p className="text-xs font-black uppercase tracking-widest text-parade-goldBright">Parade locations</p>
      <p className="mt-1 text-sm font-semibold text-white" data-testid="parade-location-summary">
        {all ? `All ${ids.length} listed locations` : ids.map(paradeLocationName).join(" · ")}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/schedule" aria-current={city ? "page" : undefined} className={pill + (city ? selected : unselected)}>City of Mobile</Link>
        <Link href="/schedule?locations=all" aria-current={all ? "page" : undefined} className={pill + (all ? selected : unselected)}>All listed locations</Link>
      </div>
      <details key={ids.join(",")} className="mt-3">
        <summary className="w-fit cursor-pointer rounded px-2 py-2 text-sm font-bold text-parade-goldSoft hover:bg-white/10">Choose locations</summary>
        <form action="/schedule" method="get" className="mt-2 space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            {PARADE_AREAS.map((area) => (
              <fieldset key={area.name} className="min-w-0 rounded-lg border border-white/25 px-3 pb-2">
                <legend className="px-1 text-sm font-semibold text-parade-goldSoft">{area.name}</legend>
                {area.locations.map(([id, name]) => (
                  <label key={id} className="flex min-h-10 items-center gap-2 text-sm font-semibold">
                    <input type="checkbox" name="locations" value={id} defaultChecked={ids.includes(id)} className="h-4 w-4 shrink-0 accent-yellow-300" />
                    {name}
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
          <p className="text-sm text-purple-100">Choose any combination. An empty selection returns to City of Mobile.</p>
          <button type="submit" className={pill + selected}>Apply locations</button>
        </form>
      </details>
    </section>
  );
}
