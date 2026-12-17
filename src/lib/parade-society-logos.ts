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
const directoryOnly = new Map<string, ParadeSocietyLogo>();

for (const entry of catalog.entries) {
  if (!eligibleArtwork.has(entry.artworkType) || pendingIdentity.has(entry.id)) continue;
  const logo = { src: entry.localAssetPath, name: entry.name };
  // Pre-existing ball directory candidates stay available there, but are not
  // introduced into other public listings before their identity is confirmed.
  if (entry.source.kind === "existing-ball-directory") {
    directoryOnly.set(nameKey(entry.name), logo);
    continue;
  }
  byId.set(entry.id, logo);
  for (const name of [entry.name, ...("aliases" in entry ? entry.aliases ?? [] : [])]) {
    byName.set(nameKey(name), logo);
  }
}

/** Exact name/alias lookup for a reusable organization emblem. */
export function getSocietyLogo(name: string): ParadeSocietyLogo | undefined {
  return byName.get(nameKey(name));
}

const ballAliases: Record<string, string> = {
  [nameKey("Krewe de Secondline/Port City Secondliners")]: "society:krewe-de-secondline",
  [nameKey("MAMGA Grand Marshal’s Ball")]: "society:elexis-i-motorcade",
  [nameKey("Order of Misfits/Monde Ball")]: "society:order-of-misfits",
};

export function getBallSocietyLogo(name: string): ParadeSocietyLogo | undefined {
  const alias = ballAliases[nameKey(name)];
  return alias ? byId.get(alias) : getSocietyLogo(name);
}

/** Only the existing society-submission directory may reuse legacy candidates. */
export function getBallDirectoryLogo(name: string): ParadeSocietyLogo | undefined {
  return getBallSocietyLogo(name) ?? directoryOnly.get(nameKey(name));
}

type BallLogoInput = {
  organization: string;
  ballVisibility?: string;
  organizationLogoUrl?: string;
  eventArtworkUrl?: string;
  flyerUrl?: string;
};

/** Preserve approved organization-specific images, never repurpose a theme or flyer as a crest. */
export function getPublishedBallLogo(ball: BallLogoInput): ParadeSocietyLogo | undefined {
  if (ball.ballVisibility === "date-only") return undefined;
  const supplied = ball.organizationLogoUrl?.trim();
  if (supplied && supplied !== ball.eventArtworkUrl?.trim() && supplied !== ball.flyerUrl?.trim()) {
    return { src: supplied, name: ball.organization };
  }
  return getBallSocietyLogo(ball.organization);
}

// Explicit parade-listing aliases, never substring or fuzzy matches.
// The MAMGA and MCA association emblems represent their own royal processions.
const paradeAliases: Record<string, string> = {
  [nameKey("Pharaohs’ Mystic Society")]: "society:pharaohs",
  [nameKey("Monday Mystics")]: "society:mlk-monday-mystics",
  [nameKey("King Elexis I")]: "society:elexis-i-motorcade",
  [nameKey("MAMGA Mammoth")]: "society:elexis-i-motorcade",
  [nameKey("Floral Parade")]: "society:mobile-carnival-association",
  [nameKey("King Felix III & Floral Parade")]: "society:mobile-carnival-association",
  [nameKey("King Felix III Parade")]: "society:mobile-carnival-association",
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
