import type { ParadeSchedule } from "@/components/ScheduleRouteViewer";

export const CITY_PARADE_GRAPHIC_TITLE = "City of Mobile Mardi Gras Parades";

export type ScheduleScope = "upcoming" | "full";

const mobileDateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const rangeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "long",
  day: "numeric",
  year: "numeric",
});

export function mobileScheduleDate(now = new Date()): string {
  const parts = mobileDateFormat.formatToParts(now);
  const get = (type: "year" | "month" | "day") => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function scheduleShareSelection(schedule: ParadeSchedule, today: string, scope: ScheduleScope) {
  const all = schedule.days.filter((day) => day.parades.length > 0);
  const upcoming = all.filter((day) => day.date >= today);
  const seasonComplete = all.length > 0 && upcoming.length === 0;
  const selectedScope = seasonComplete ? "full" : scope;
  const isRemaining = selectedScope === "upcoming" && upcoming.length > 0 && upcoming.length < all.length;
  const days = selectedScope === "upcoming" ? upcoming : all;
  let displayDateRange = schedule.displayDateRange;
  if (isRemaining) {
    const start = new Date(`${days[0].date}T00:00:00Z`);
    const end = new Date(`${days[days.length - 1].date}T00:00:00Z`);
    displayDateRange = start.getTime() === end.getTime()
      ? rangeFormat.format(start)
      : rangeFormat.formatRange(start, end);
  }
  return { days, displayDateRange, selectedScope, seasonComplete, isRemaining };
}
