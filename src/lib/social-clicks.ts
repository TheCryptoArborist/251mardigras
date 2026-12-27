import { MG251_SOCIAL_LINKS } from "./social-links";

const categories = ["home", "news", "schedule", "society", "events", "watch", "replays", "links", "other"];
const placements = ["header", "footer", "news-feature", "channels", "content"];
const destinations = ["News", "Timeline", ...MG251_SOCIAL_LINKS.map(x => x.label)];

export function clickKey(page: string, placement: string, destination: string) {
  if (!categories.includes(page) || !placements.includes(placement) || !destinations.includes(destination)) return null;
  return [page, placement, destination].join("/");
}

export function pageCategory(path: string) {
  const section = path.split("/")[1];
  if (!section) return "home";
  if (section === "mystic-societies") return "society";
  return categories.includes(section) ? section : "other";
}

export function centralDay(now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Chicago" }).format(now);
}
