import { createParadeShareEvent, getTimeRemaining, type CountdownEvent, type TimeRemaining } from "./countdown-share";
import { mobileDateKey } from "./parade-day-discovery";

// The next Carnival date is known; the City has not published its 2028 parade times.
// This countdown targets the start of Mardi Gras Day in Mobile, not a parade start.
export const NEXT_MARDI_GRAS_DAY = {
  label: "Mardi Gras Day 2028",
  dateLabel: "Tuesday, February 29, 2028",
  startsAt: Date.parse("2028-02-29T00:00:00-06:00")
} as const;

type ScheduleDay = {
  date: string;
  parades: Parameters<typeof createParadeShareEvent>[0][];
};

type TimedParade = CountdownEvent & { startsAt: number; paradeId: string };

export function createHomepageParadeEvents(days: ScheduleDay[]): CountdownEvent[] {
  return days.flatMap((day) => day.parades.map((parade) => createParadeShareEvent(parade, day)))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.startsAt ?? Infinity) - (b.startsAt ?? Infinity));
}

export type HomepageCountdownState =
  | { kind: "parades"; events: TimedParade[]; remaining: TimeRemaining }
  | { kind: "awaiting-time"; events: CountdownEvent[] }
  | { kind: "next-mardi-gras"; remaining: TimeRemaining }
  | { kind: "schedule-pending" };

export function selectHomepageCountdown(events: CountdownEvent[], now: number): HomepageCountdownState {
  const timed = events.filter((event): event is TimedParade =>
    Boolean(event.paradeId) && event.startsAt !== null && Number.isFinite(event.startsAt));
  const future = timed.filter((event) => event.startsAt > now).sort((a, b) => a.startsAt - b.startsAt);
  if (future.length) {
    const nextStart = future[0].startsAt;
    // All parades with an identical published start share the same countdown.
    // Each keeps its own identity, route, details page, and share graphic.
    return { kind: "parades", events: future.filter((event) => event.startsAt === nextStart), remaining: getTimeRemaining(now, nextStart) };
  }

  const today = mobileDateKey(new Date(now));
  const untimed = events.filter((event) => event.startsAt === null && today !== null && event.date >= today);
  if (untimed.length) return { kind: "awaiting-time", events: untimed };

  if (timed.length && now < NEXT_MARDI_GRAS_DAY.startsAt) {
    return { kind: "next-mardi-gras", remaining: getTimeRemaining(now, NEXT_MARDI_GRAS_DAY.startsAt) };
  }
  return { kind: "schedule-pending" };
}

export function getHomepageTodayParades(events: CountdownEvent[], now: number) {
  const today = mobileDateKey(new Date(now));
  return today ? events.filter((event) => event.date === today) : [];
}
