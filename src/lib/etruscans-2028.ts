export const ETRUSCANS_2028_PATH = "/mystic-societies/etruscans/2028-ball-countdown";

export const ETRUSCANS_2028_MILESTONES = [
  {
    id: "ball",
    title: "77th Annual Ball",
    dateTime: "2028-01-29T20:00:00-06:00",
    reached: "The scheduled ball time has arrived."
  },
  {
    id: "theme-reveal",
    title: "Theme Reveal",
    dateTime: "2027-04-08T19:00:00-05:00",
    reached: "The scheduled theme reveal time has arrived."
  }
] as const;

const centralDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "full",
  timeZone: "America/Chicago"
});
const centralTime = new Intl.DateTimeFormat("en-US", {
  timeStyle: "short",
  timeZone: "America/Chicago"
});

export function formatEtruscansMilestone(dateTime: string) {
  const date = new Date(dateTime);
  return { dateLabel: centralDate.format(date), timeLabel: `${centralTime.format(date)} CT` };
}
