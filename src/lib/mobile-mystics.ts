import type { CountdownEvent } from "./countdown-share";

const targetDateTime = "2027-01-30T19:00:00-06:00";

export const MOBILE_MYSTICS_BALL_COUNTDOWN = {
  path: "/mystic-societies/mobile-mystics/ball-countdown",
  eventSlug: "mobile-mystics-mardi-gras-ball-2027",
  logoPath: "/images/event-logos/mobile-mystics-logo.jpg",
  logoAlt: "Mobile Mystics crest",
  artwork: "/images/mystic-societies/mobile-mystics-ball-2027.webp",
  artworkAlt: "Mobile Mystics 2027 Ball flyer with blue and purple spotlights over a crowd and DJ",
  artworkSize: { width: 972, height: 1296 },
  venue: "Mobile Convention Center",
  doorsTimeLabel: "6:00 PM CT",
  targetDateTime,
  performers: ["Future Astronaut", "Mario Mena Band", "Catawampus", "Fat Lincoln", "Keith “Mailman” Burns", "Eddie Brown Karaoke"],
  event: {
    societyId: "mobile-mystics",
    name: "Mobile Mystics 2027 Ball",
    date: "2027-01-30",
    dateLabel: "January 30, 2027",
    shortDateLabel: "Jan. 30, 2027",
    weekdayDateLabel: "Saturday, January 30, 2027",
    fullDateLabel: "January 30, 2027 • 7:00 PM CT",
    timeLabel: "7:00 PM CT",
    startsAt: Date.parse(targetDateTime)
  } satisfies CountdownEvent
} as const;
