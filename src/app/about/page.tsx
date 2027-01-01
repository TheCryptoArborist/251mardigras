import Link from "next/link";
import { Guide } from "@/components/VisitorGuide";
import { createPageMetadata } from "@/lib/seo";
import schedule from "../../../data/parade-schedule-2027.json";

const info = { title: "About MG251", path: "/about", description: "MG251 is an independent guide to Mardi Gras in Mobile, Alabama, with original parade photography, livestreams, schedules and interactive route maps." };
export const metadata = createPageMetadata(info);

export default function About() {
  return <Guide {...info} label="Mardi Gras · Mobile, Alabama" intro={info.description}>
    <h2>Our view from the parade route</h2>
    <p>2027 marks our seventh season of parade coverage. We photograph and film Carnival from the street, from marching bands and float riders to the people catching throws along the barricades. Our focus is Mobile, with neighboring communities included in the regional schedule.</p>
    <p>Join our <Link href="/watch">livestreams</Link>, explore <Link href="/replays">parade replays</Link> or visit <a href="https://www.youtube.com/@MobileMardiGras">MG251 on YouTube</a>.</p>
    <h2>How we check parade information</h2>
    <p>Our downtown listings draw on the <a href={schedule.source.url}>City of Mobile’s schedule and route maps</a>. Times are Central. For closures and safety changes, check <a href="https://www.mobilepd.org/mardi-gras/">Mobile Police</a> and our <Link href="/news">updates</Link>. Official instructions take precedence.</p>
    <h2>Have a correction or a photograph to share?</h2>
    <p>Message <a href="https://www.facebook.com/mardigrasmobileal">Mardi Gras – Mobile, AL on Facebook</a> with the event name, date and a link to the announcement. For photographs, include the photographer’s name and whether we have permission to share them.</p>
    <p>New to Mobile? Start with our <Link href="/mobile-mardi-gras">Mardi Gras visitor guide</Link>.</p>
  </Guide>;
}
