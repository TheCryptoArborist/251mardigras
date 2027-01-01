import Link from "next/link";
import { answers } from "@/lib/mobile-answers";
import { absoluteUrl, breadcrumbJsonLd, createPageMetadata, jsonLdScript } from "@/lib/seo";

const title = "Mobile Mardi Gras 2027 FAQ";
export const metadata = createPageMetadata({
  title,
  description: "Find Mobile, Alabama parade dates, Joe Cain Day and Fat Tuesday start times, route maps, downtown parking and live coverage.",
  path: "/faq"
});

export default function VisitorAnswers() {
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    url: absoluteUrl("/faq"),
    name: title,
    publisher: { "@id": absoluteUrl("/#organization") },
    mainEntity: answers.map(({ id, question, answer }) => ({
      "@type": "Question", name: question, url: absoluteUrl(`/faq#${id}`),
      acceptedAnswer: { "@type": "Answer", text: answer }
    }))
  };
  const crumbs = breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: title, path: "/faq" }]);
  return (
    <article className="mx-auto max-w-3xl px-5 py-10 text-parade-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript([faq, crumbs])} />
      <Link href="/" className="font-bold text-parade-purple underline underline-offset-4">MG251 · Mobile, Alabama</Link>
      <h1 className="mt-3 text-3xl font-black sm:text-5xl">{title}</h1>
      <p className="my-4 text-parade-ink">MG251 is an independent guide. All times are Central. Check the city and organizer notices for changes before you head out.</p>
      <nav aria-label="Jump to a question" className="mb-6 flex flex-wrap gap-2">
        {answers.map(a => <a key={a.id} href={`#${a.id}`} className="rounded-full bg-parade-goldBright inline-flex min-h-11 items-center px-4 py-2 text-sm font-bold capitalize text-parade-purpleDeep hover:underline">{a.id.replaceAll("-", " ")}</a>)}
      </nav>
      {answers.map(({ id, question, answer, links }) => (
        <section key={id} id={id} className="scroll-mt-28 border-t border-parade-muted/50 py-6">
          <h2 className="text-xl font-black">{question}</h2>
          <p className="mt-2 leading-7 text-parade-ink">{answer}</p>
          <ul className="mt-3 space-y-2 text-sm font-bold leading-6 text-parade-purple">
            {links.map(l => <li key={l.href}><Link href={l.href} prefetch={false} className="underline underline-offset-4">{l.label}</Link></li>)}
          </ul>
        </section>
      ))}
    </article>
  );
}
