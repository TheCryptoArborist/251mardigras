import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { absoluteUrl, breadcrumbJsonLd, jsonLdScript } from "@/lib/seo";
import { guidePath, topics, topicKeys } from "@/lib/visitor-guides";

export function GuideLinks({ omit = "" }: { omit?: string }) {
  return <nav aria-label="More Mobile guides" className="mt-9 border-t border-parade-line pt-5">
    <h2 className="text-xl font-black text-parade-purpleDeep">Plan your visit</h2>
    {topicKeys.filter(key => key !== omit).map(key =>
      <Link key={key} href={guidePath + "/" + key} className="flex min-h-14 items-center justify-between gap-4 border-b border-parade-line py-3 font-bold text-parade-purple hover:underline">
        {topics[key].title}<ArrowRight aria-hidden className="h-5 w-5 shrink-0" />
      </Link>
    )}
  </nav>;
}

export function Guide({ title, description, path, intro, children, label = "Visitor guide" }: {
  title: string; description: string; path: string; intro: React.ReactNode; children: React.ReactNode; label?: string
}) {
  const nested = path.startsWith(guidePath + "/");
  const crumbs = [{ name: "Home", path: "/" }, ...(nested ? [{ name: "Visitor guide", path: guidePath }] : []), { name: title, path }];
  const page = {
    "@context": "https://schema.org", "@type": path === "/about" ? "AboutPage" : "WebPage",
    url: absoluteUrl(path), name: title, description, inLanguage: "en-US",
    isPartOf: { "@id": absoluteUrl("/#website") }, publisher: { "@id": absoluteUrl("/#organization") },
    ...(path === "/about" ? { mainEntity: { "@id": absoluteUrl("/#organization") } } : {})
  };
  return <article className="text-parade-ink">
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript([page, breadcrumbJsonLd(crumbs)])} />
    <header className="border-b-4 border-parade-goldBright bg-gradient-to-br from-parade-purpleDeep to-parade-purple text-white">
      <div className="mx-auto max-w-3xl px-5 py-8 sm:py-12">
        <Link className="text-sm font-bold text-parade-goldBright underline" href={nested ? guidePath : "/"}>← {nested ? "Mobile Mardi Gras visitor guide" : "MG251 home"}</Link>
        <p className="mt-7 text-xs font-black uppercase tracking-[.16em] text-parade-goldSoft">{label}</p>
        <h1 className="mt-2 text-3xl font-black leading-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 text-lg leading-7 text-purple-100">{intro}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/schedule" className="rounded-full bg-parade-goldBright px-5 py-3 font-black text-parade-purpleDeep hover:bg-parade-goldSoft">Parade schedule</Link>
          <Link href="/schedule#all-route-maps" className="rounded-full border border-white/60 px-5 py-3 font-bold hover:bg-white/10">Route maps</Link>
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-3xl px-5 pb-12 pt-2 text-base leading-7 sm:text-lg sm:leading-8 [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-black [&_h2]:text-parade-purpleDeep [&_p]:mb-4 [&_p_a]:font-bold [&_p_a]:text-parade-purple [&_p_a]:underline">
      {children}
    </div>
  </article>;
}
