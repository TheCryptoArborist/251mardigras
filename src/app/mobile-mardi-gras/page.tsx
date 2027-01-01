import Link from "next/link";
import { Guide, GuideLinks } from "@/components/VisitorGuide";
import { guidePath, joe, fat, year } from "@/lib/visitor-guides";
import { createPageMetadata } from "@/lib/seo";
import { seasonAnswer } from "@/lib/mobile-answers";

const info = { title: "Mardi Gras in Mobile, Alabama", path: guidePath,
  description: "A local guide to Mobile Carnival, from Joe Cain Day and Fat Tuesday to parade routes, family viewing, parking and MG251 livestreams." };
export const metadata = createPageMetadata(info);

export default function MobileGuide() {
  return <Guide {...info} label={"MG251 visitor guide · " + year} intro="Mobile celebrates Carnival with downtown parades, marching bands, masked riders and formal balls. You can watch street parades for free. Bring a bag for the beads, doubloons and MoonPies tossed from the floats.">
    <h2>When is Mardi Gras in Mobile?</h2>
    <p>{seasonAnswer} These dates cover the city. For Dauphin Island, the Eastern Shore and the beaches, check the <Link href="/schedule?locations=all">regional schedule</Link>.</p>
    <p><Link href={guidePath + "/joe-cain-day"}>Joe Cain Day</Link> falls on {joe.label}. The Monday between Joe Cain Day and <Link href={guidePath + "/fat-tuesday"}>Fat Tuesday, {fat.label}</Link>, is Lundi Gras. All times on MG251 are Central.</p>
    <h2>What makes Mobile’s Carnival different?</h2>
    <p>Listen for a brass band on Joe Cain Sunday. Watch for the veiled mourners known as the Merry Widows. On Fat Tuesday evening, look for Folly chasing Death around a broken column in the Order of Myths parade. The story behind those figures goes back generations.</p>
    <p>Local groups called mystic societies plan the floats, choose themes and host balls. A spot along the street is open to spectators. A <Link href="/balls">ball</Link> can require an invitation and formal attire. Read about <Link href="/history">Mobile’s Carnival traditions</Link> before you go.</p>
    <h2>Where should I start?</h2>
    <p>For a short first visit, pick one daytime parade and one block along its route. For an evening downtown, choose a lighted stretch and a meeting place before the crowds arrive. Check <Link href="/parking-access">parking and accessible viewing</Link> and the <Link href="/weather">forecast</Link> before leaving.</p>
    <p>Want to see the crowd before you pick a spot? Browse <Link href="/replays">MG251’s parade replays</Link> or <Link href="/watch">watch live</Link> when we’re on the route.</p>
    <GuideLinks />
    <h2>Where can I check for changes?</h2>
    <p>Check <Link href="/news">MG251 updates</Link>, the <a href="https://www.cityofmobile.gov/residents/mardi-gras/">City of Mobile</a> and <a href="https://www.mobilepd.org/mardi-gras/">Mobile Police</a> for day-of notices. See our <Link href="/faq">parade FAQ</Link> and <Link href="/about">how MG251 covers Carnival</Link>.</p>
  </Guide>;
}
