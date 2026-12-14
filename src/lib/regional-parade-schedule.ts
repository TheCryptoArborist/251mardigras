import citySchedule from "../../data/parade-schedule-2027.json";
import regionalParades from "../../data/regional-parades-2027.json";
import { CITY_PARADE_GRAPHIC_TITLE } from "@/lib/schedule-share";
import type { ParadeDay, ParadeSchedule } from "@/components/ScheduleRouteViewer";

export const PARADE_AREAS = [
  { name: "Mobile County", locations: [
    ["mobile", "City of Mobile"], ["dauphin-island", "Dauphin Island"], ["saraland", "Saraland"],
    ["prichard", "Prichard"], ["dauphin-island-parkway", "Dauphin Island Parkway"],
  ] },
  { name: "Eastern Shore & Inland Baldwin", locations: [
    ["daphne", "Daphne"], ["fairhope", "Fairhope"], ["spanish-fort", "Spanish Fort"],
    ["robertsdale", "Robertsdale"], ["loxley", "Loxley"], ["elberta", "Elberta"],
    ["foley", "Foley"], ["mullet-point", "Mullet Point"],
  ] },
  { name: "Alabama Beaches", locations: [
    ["gulf-shores", "Gulf Shores"], ["orange-beach", "Orange Beach"], ["fort-morgan", "Fort Morgan"],
  ] },
] as const;

const locations = PARADE_AREAS.flatMap(({ locations }) => [...locations]);
export const ALL_PARADE_LOCATIONS = locations.map(([id]) => id);
export type ParadeLocationId = (typeof ALL_PARADE_LOCATIONS)[number];
const ALL_SET = new Set<string>(ALL_PARADE_LOCATIONS);
const weekdayFormat = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const rangeFormat = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

export function readParadeLocations(input?: string | string[]): ParadeLocationId[] {
  const values = Array.isArray(input) ? input : [input ?? ""];
  const requested = new Set(values.flatMap((value) => value.split(",")).filter((id) => id === "all" || ALL_SET.has(id)));
  if (requested.has("all")) return [...ALL_PARADE_LOCATIONS];
  const selected = ALL_PARADE_LOCATIONS.filter((id) => requested.has(id));
  return selected.length ? selected : ["mobile"];
}

export function isCityOnly(ids: ParadeLocationId[]) {
  return ids.length === 1 && ids[0] === "mobile";
}

const cityRoutes = new Set(citySchedule.days.flatMap((day) => day.parades.map(({ route }) => route)));

export function readCityParadeRoute(ids: ParadeLocationId[], input?: string | string[]) {
  return isCityOnly(ids) && typeof input === "string" && cityRoutes.has(input) ? input : "";
}

export function scheduleLocationPath(ids: ParadeLocationId[], route = "") {
  if (isCityOnly(ids)) return route ? `/schedule?route=${encodeURIComponent(route)}` : "/schedule";
  const query = ids.length === ALL_PARADE_LOCATIONS.length ? "all" : ids.join(",");
  return `/schedule?locations=${query}`;
}

export function paradeLocationName(id: ParadeLocationId) {
  return locations.find(([key]) => key === id)?.[1] ?? "City of Mobile";
}

export function getParadeGraphicTitle(ids: ParadeLocationId[]) {
  if (isCityOnly(ids)) return CITY_PARADE_GRAPHIC_TITLE;
  return `${ids.length === 1 ? paradeLocationName(ids[0]) : "Mobile Area"} Mardi Gras Parades`;
}

export function getLocationSchedule(ids: ParadeLocationId[]): ParadeSchedule {
  const city = citySchedule as ParadeSchedule;
  if (isCityOnly(ids)) return { ...city, title: "2027 City of Mobile Mardi Gras Parade Schedule", shareGraphicTitle: getParadeGraphicTitle(ids) };
  const labels = new Set<string>(ids.map(paradeLocationName));
  const baseDays = new Map(city.days.map((day) => [day.date, day]));
  const combined = new Map<string, ParadeDay>();
  if (labels.has("City of Mobile")) {
    for (const day of city.days) combined.set(day.date, {
      ...day, parades: day.parades.map((parade) => ({ ...parade, location: "City of Mobile" })),
    });
  }
  for (const { id, name, date, time, location, route, status, officialRouteMapUrl } of regionalParades) {
    if (!labels.has(location)) continue;
    let day = combined.get(date);
    if (!day) {
      day = { date, label: weekdayFormat.format(new Date(`${date}T00:00:00Z`)), specialLabel: baseDays.get(date)?.specialLabel, parades: [] };
      combined.set(date, day);
    }
    const hour = Number(time.slice(0, 2));
    const displayTime = time ? `${hour % 12 || 12}:${time.slice(3)} ${hour < 12 ? "AM" : "PM"}` : "Time TBA";
    day.parades.push({
      id, name, time: displayTime, location, regional: true,
      route: route || "Route TBA", routeStatus: status.route, timeStatus: status.time,
      officialRouteMapUrl: status.route === "city_announced" ? officialRouteMapUrl : undefined,
    });
  }
  const days = [...combined.values()].sort((a, b) => a.date.localeCompare(b.date));
  for (const day of days) day.parades.sort((a, b) => timeRank(a.time) - timeRank(b.time));
  const start = new Date(`${days[0].date}T00:00:00Z`);
  const end = new Date(`${days[days.length - 1].date}T00:00:00Z`);
  return {
    ...city, days, lastTranscribedAt: "2026-12-13",
    title: `2027 ${ids.length === 1 ? paradeLocationName(ids[0]) : "Mobile Area"} Mardi Gras Parade Schedule`,
    shareGraphicTitle: getParadeGraphicTitle(ids),
    displayDateRange: start.getTime() === end.getTime() ? rangeFormat.format(start) : rangeFormat.formatRange(start, end),
  };
}

export function filterScheduleByRoute(schedule: ParadeSchedule, route: string): ParadeSchedule {
  if (!route) return schedule;
  const days = schedule.days
    .map((day) => ({ ...day, parades: day.parades.filter((parade) => parade.route === route) }))
    .filter((day) => day.parades.length);
  if (!days.length) return schedule;
  const start = new Date(`${days[0].date}T00:00:00Z`);
  const end = new Date(`${days[days.length - 1].date}T00:00:00Z`);
  return {
    ...schedule, days,
    shareGraphicTitle: `${schedule.shareGraphicTitle ?? CITY_PARADE_GRAPHIC_TITLE} · ${route}`,
    displayDateRange: start.getTime() === end.getTime() ? rangeFormat.format(start) : rangeFormat.formatRange(start, end),
  };
}

function timeRank(time: string) {
  if (time === "Noon") return 720;
  const match = /^(\d+):(\d+) (AM|PM)$/.exec(time);
  return match ? (Number(match[1]) % 12 + (match[3] === "PM" ? 12 : 0)) * 60 + Number(match[2]) : Infinity;
}
