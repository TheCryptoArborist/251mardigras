import schedule from "../../data/parade-schedule-2027.json";

const { days, season, source } = schedule;
const opening = days[0];
const first = opening.parades[0];
const city = { label: "City of Mobile parade schedule and maps", href: source.url };

export const seasonAnswer = `Mardi Gras parades in Mobile, Alabama, run from ${opening.label} through ${schedule.mardiGrasDay}. ${first.name} opens the city schedule at ${first.time} Central on ${first.route}.`;

const specialDays = days.flatMap(day => {
  if (!day.specialLabel) return [];
  const name = day.specialLabel.includes("Fat Tuesday") ? "Fat Tuesday" : day.specialLabel;
  return [{
    id: name.toLowerCase().replaceAll(" ", "-"),
    question: `When is ${name} in Mobile in ${season}, and which parades roll?`,
    answer: `${name} falls on ${day.label}, ${season}. The first Mobile parade that day is ${day.parades[0].name} at ${day.parades[0].time} Central.`,
    links: day.parades.map(p => ({ label: `${p.time} · ${p.name} · ${p.route}`, href: `/schedule/${p.id}` }))
  }];
});

export const answers = [
  {
    id: "dates",
    question: `When do Mobile Mardi Gras parades start in ${season}?`,
    answer: seasonAnswer,
    links: [{ label: "Full Mobile schedule", href: "/schedule" }, city]
  },
  ...specialDays,
  {
    id: "routes",
    question: "Do all Mobile parades follow Route A?",
    answer: "No. Route A is the default downtown route, but some parades take a different route. Check the route beside the parade name before choosing a viewing spot.",
    links: [{ label: "Route maps", href: "/schedule#all-route-maps" }, city]
  },
  {
    id: "parking",
    question: "Where can I find parade parking and street closure information?",
    answer: "Use the City of Mobile parking guide to choose a lot. Mobile Police say downtown street closures begin one hour before each scheduled parade. Check posted signs for parking restrictions, including gold Mardi Gras no-parking signs.",
    links: [
      { label: "Parking and accessibility", href: "/parking-access" },
      { label: "City parking guide", href: "https://www.cityofmobile.gov/mardi-gras-parade-parking/" },
      { label: "Mobile Police guidance", href: "https://www.mobilepd.org/mardi-gras" }
    ]
  },
  {
    id: "regional",
    question: "How can I find parades outside the City of Mobile?",
    answer: "Choose a location on the schedule to see parades in other Mobile County and Baldwin County communities. Check the town and route on each listing before traveling.",
    links: [{ label: "All locations", href: "/schedule?locations=all" }]
  },
  {
    id: "watch",
    question: "Where can I watch Mobile Mardi Gras online?",
    answer: "MG251 carries live parade coverage on the Mobile Mardi Gras YouTube channel. Check the live page for the current broadcast or choose a replay to watch a past parade.",
    links: [{ label: "Watch live", href: "/watch" }, { label: "Parade replays", href: "/replays" }]
  }
];
