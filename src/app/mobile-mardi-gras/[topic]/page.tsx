import Link from "next/link";
import { notFound } from "next/navigation";
import { Guide, GuideLinks } from "@/components/VisitorGuide";
import { guidePath, topics, topicKeys, type Topic } from "@/lib/visitor-guides";
import { createPageMetadata } from "@/lib/seo";
import schedule from "../../../../data/parade-schedule-2027.json";

export const dynamicParams = false;
export const generateStaticParams = () => topicKeys.map(topic => ({ topic }));
type Props = { params: Promise<{ topic: string }> };

function resolve(slug: string) {
  if (!topicKeys.includes(slug as Topic)) notFound();
  const key = slug as Topic;
  const entry = topics[key];
  return { key, entry, info: { title: entry.title, description: entry.description, path: guidePath + "/" + key } };
}

export async function generateMetadata({ params }: Props) {
  return createPageMetadata(resolve((await params).topic).info);
}

export default async function TopicPage({ params }: Props) {
  const { key, entry, info } = resolve((await params).topic);
  const example = schedule.days.find(d => d.parades[0]?.name === "Bayport Parading Society");
  return <Guide {...info} intro={info.description}>
    {key === "joe-cain-day" && <>
      <h2>What is the People’s Parade?</h2>
      <p>On the Sunday before Mardi Gras, Mobile celebrates Joe Cain’s role in reviving Carnival after the Civil War. The People’s Parade brings walking groups and neighborhood humor to the street. Watch the marchers for homemade costumes and local jokes.</p>
      <p>The Merry Widows mourn Joe in black veils at Church Street Graveyard. That tradition is separate from the afternoon parade starts below. Read <Link href="/history">how Joe Cain Day began</Link>.</p>
      <h2>Can I see everything from one spot?</h2>
      <p>Compare Route E for King Elexis I with Route A for the Joe Cain Marchers before choosing a block. If the marchers are your priority, settle on Route A early and stay there for the groups that follow.</p>
    </>}
    {key === "fat-tuesday" && <>
      <h2>How do I plan Mardi Gras Day?</h2>
      <p>Fat Tuesday is the last day of Carnival before Ash Wednesday. For a morning visit, start with the Order of Athena. Stay along Route A for the Knights of Revelry, King Felix III and the Comic Cowboys. Look for the Cowboys’ satirical signs.</p>
      <h2>Which parades take a different route?</h2>
      <p>Open Route B for the Mobile Area Mardi Gras Association’s Mammoth Parade and Route C for the Order of Myths finale. Check which side of the barricades you’ll need to be on for your walk back. Watch for Folly chasing Death on the final society’s emblem float.</p>
    </>}
    {"day" in entry && <>
      <h2>{entry.day.label} parade lineup</h2>
      <p>Times are Central and mark the start of each parade. Floats will reach your block later. Select a parade to open its map.</p>
      <ul>{entry.day.parades.map(p => <li key={p.id}>
        <Link className="flex flex-wrap items-baseline gap-x-3 border-b border-parade-line py-3 font-bold text-parade-purple hover:underline" href={"/schedule/" + p.id}>
          <span className="tabular-nums">{p.time}</span><span>{p.name}</span><span className="ml-auto">{p.route}</span>
        </Link>
      </li>)}</ul>
    </>}
    {key === "family-viewing" && <>
      <h2>Where can families start looking?</h2>
      <p><a href="https://www.alabama.travel/plan-your-trip/road-trips/mobile-a-romantic-getaway/">Alabama Tourism</a> suggests the area near Fort Condé along Church and Royal streets and the area around Bienville Square. Check the parade map for the exact block. These are starting points for planning, with no guarantee of a reserved family section or restrooms.</p>
      <h2>Which street is on our route?</h2>
      <p>For Route A, look along Government Street or Spring Hill Avenue. For Route B, check South Royal Street. For Route C, look at South Conception Street. Compare the <a href="https://www.mobile.org/blog/post/mobile-mardi-gras-101/">Visit Mobile guide</a> with the current route before picking a corner.</p>
      <h2>What should we plan with children?</h2>
      <p>Choose a daytime start, locate a restroom and choose a meeting point on your side of the route. Put a contact card in each child’s pocket. Point out a uniformed officer to ask for help if separated. Stay behind the barricades, even when a throw lands just out of reach. Review <a href="https://www.mobilepd.org/mardi-gras/">Mobile Police guidance</a> before you go.</p>
    </>}
    {key === "first-time-visitors" && <>
      <h2>Pick a parade before picking a street</h2>
      <p>Downtown street parades are free to watch. Choose a daytime parade if you want to find your way in daylight. Open its map and pick a corner along the colored line. The route letter tells you where the floats go.</p>
      {example && <p>Try <Link href={"/schedule/" + example.parades[0].id}>{example.parades[0].name}</Link> on {example.label}, {schedule.season}. It starts at {example.parades[0].time} Central on {example.parades[0].route}. Follow the line from the starting point to see how far the parade travels before it reaches you.</p>}
      <h2>Plan the walk back</h2>
      <p>Pick a parking spot on the same side of the route as your viewing spot. Save a photo of the nearest street sign. Check closures before leaving and allow time to walk in. A street you crossed on arrival may be closed when you leave.</p>
      <h2>What do I bring?</h2>
      <p>Bring comfortable shoes, water and a bag for throws. Check the <Link href="/weather">forecast</Link> for your return walk. Stay behind the barricades and leave anything that falls in the street. See the <Link href="/faq">parade FAQ</Link> for more.</p>
    </>}
    <h2>Before you head downtown</h2>
    <p>Check the <a href={schedule.source.url}>City of Mobile parade schedule and maps</a>, <Link href="/parking-access">parking and access guide</Link> and <Link href="/news">latest notices</Link>. Follow posted signs and officers’ directions on the day.</p>
    <GuideLinks omit={key} />
  </Guide>;
}
