import catalog from "../../data/society-logo-catalog.json" with { type: "json" };

export type ParadeSocietyLogo = { src: string; name: string };

const eligibleArtwork = new Set(["organization-emblem-candidate", "society-emblem", "association-emblem", "event-organization-emblem"]);
// The audit notes that this particular image may belong to Krewe of the Avenue.
const pendingIdentity = new Set(["society:mlk-business-civic"]);

function nameKey(name: string) {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

const byName = new Map<string, ParadeSocietyLogo>();
const byId = new Map<string, ParadeSocietyLogo>();

for (const entry of catalog.entries) {
  if (!eligibleArtwork.has(entry.artworkType) || pendingIdentity.has(entry.id)) continue;
  const logo = { src: entry.localAssetPath, name: entry.name };
  byId.set(entry.id, logo);
  for (const name of [entry.name, ...("aliases" in entry ? entry.aliases ?? [] : [])]) {
    byName.set(nameKey(name), logo);
  }
}

// Explicit parade-listing aliases, never substring or fuzzy matches.
// MAMGA's association emblem represents its own royal processions.
const paradeAliases: Record<string, string> = {
  [nameKey("Pharaohs’ Mystic Society")]: "society:pharaohs",
  [nameKey("Monday Mystics")]: "society:mlk-monday-mystics",
  [nameKey("King Elexis I")]: "society:elexis-i-motorcade",
  [nameKey("MAMGA Mammoth")]: "society:elexis-i-motorcade",
  // The combined listing includes Mystics of Pleasure; the alt text identifies
  // only that society, not The Marshals.
  [nameKey("Mystics of Pleasure with The Marshals")]: "society:mystics-of-pleasure",
};

export function getParadeSocietyLogo(parade: { id: string; name: string }): ParadeSocietyLogo | undefined {
  // The schedule uses "Joe Cain Marchers" for the Joe Cain Procession.
  // Do not apply this emblem to the separately listed Joe Cain Society.
  if (parade.id.startsWith("joe-cain-procession-") && nameKey(parade.name) === nameKey("Joe Cain Marchers")) {
    return byId.get("society:joe-cain-procession");
  }
  const key = nameKey(parade.name);
  const alias = paradeAliases[key];
  return alias ? byId.get(alias) : byName.get(key);
}

export function getParadeSocietyLogoMap(schedule: { days: { parades: { id: string; name: string }[] }[] }): Record<string, ParadeSocietyLogo> {
  const logos: Record<string, ParadeSocietyLogo> = {};
  for (const day of schedule.days) {
    for (const parade of day.parades) {
      const logo = getParadeSocietyLogo(parade);
      if (logo) logos[parade.id] = logo;
    }
  }
  return logos;
}
