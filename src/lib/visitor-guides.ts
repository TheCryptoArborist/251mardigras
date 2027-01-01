import schedule from "../../data/parade-schedule-2027.json";

function dayFor(label: string) {
  const day = schedule.days.find(d => d.specialLabel?.includes(label));
  if (!day) throw new Error("Missing parade day: " + label);
  return day;
}

export const joe = dayFor("Joe Cain Day");
export const fat = dayFor("Fat Tuesday");
export const year = schedule.season;
export const guidePath = "/mobile-mardi-gras";
export const topics = {
  "first-time-visitors": {
    title: "Your first Mobile Mardi Gras parade",
    description: "Choose a parade, read a route map and plan your walk back to the car after the last float."
  },
  "family-viewing": {
    title: "Where to watch Mobile Mardi Gras with kids",
    description: "Compare downtown viewing spots by parade route and plan a daytime outing with children."
  },
  "joe-cain-day": {
    title: "Joe Cain Day in Mobile, " + year,
    description: "Joe Cain Day is " + joe.label + ", " + year + ". Find the marchers, parade times and routes for the Sunday before Fat Tuesday.",
    day: joe
  },
  "fat-tuesday": {
    title: "Fat Tuesday in Mobile, " + year,
    description: "Fat Tuesday is " + fat.label + ", " + year + ". Plan the day from the first parade to the evening finale with downtown Mobile route maps.",
    day: fat
  }
};
export type Topic = keyof typeof topics;
export const topicKeys = Object.keys(topics) as Topic[];
export const guidePaths = [guidePath, "/about", ...topicKeys.map(key => guidePath + "/" + key)];
