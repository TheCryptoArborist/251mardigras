"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { LemonteesForm } from "./LemonteesForm";

const catalogs = [
  {
    id: "tree-collection",
    title: "Our Trees Grow Beads",
    description: "Shop the signature collection of tees, polos, sweatshirts, hats, and stickers.",
    formId: "241085052893155"
  },
  {
    id: "online-shop",
    title: "Lemon T’s Online Shop",
    description: "Browse the wider selection of Mobile-themed and seasonal shirts, hats, and more.",
    formId: "230194498187164"
  }
];

export function LemonteesCatalogs() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [visited, setVisited] = useState(() => new Set([0]));
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function selectCatalog(index: number) {
    setActiveIndex(index);
    setVisited((previous) => previous.has(index) ? previous : new Set(previous).add(index));
  }

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = catalogs.length - 1;
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = index === 0 ? last : index - 1; break;
      case "ArrowRight": next = index === last ? 0 : index + 1; break;
      case "Home": next = 0; break;
      case "End": next = last; break;
      default: return;
    }
    event.preventDefault();
    tabs.current[next]?.focus();
  }

  return (
    <div className="min-w-0 overflow-hidden rounded-[1.6rem] border border-parade-gold/40 bg-white shadow-card">
      <div role="tablist" aria-label="Lemon T’s catalogs" className="grid grid-cols-2 gap-2 border-b border-parade-gold/35 bg-parade-goldSoft p-3 sm:flex sm:px-6">
        {catalogs.map(({ id, title }, index) => (
          <button
            key={id}
            ref={(element) => { tabs.current[index] = element; }}
            id={`${id}-tab`}
            type="button"
            role="tab"
            aria-selected={activeIndex === index}
            aria-controls={id}
            tabIndex={activeIndex === index ? 0 : -1}
            onClick={() => selectCatalog(index)}
            onKeyDown={(event) => moveFocus(event, index)}
            className="min-h-11 min-w-0 rounded-xl border border-parade-purple/20 bg-white px-2 py-2 text-sm font-bold text-parade-purpleDark hover:border-parade-purple aria-selected:border-parade-purple aria-selected:bg-parade-purple aria-selected:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-parade-purpleDark sm:px-5 sm:text-base"
          >
            {title}
          </button>
        ))}
      </div>

      {catalogs.map(({ id, title, description, formId }, index) => (
        <section
          key={id}
          id={id}
          role="tabpanel"
          aria-labelledby={`${id}-tab`}
          hidden={activeIndex !== index}
          className="min-w-0"
        >
          <div className="border-b border-parade-gold/35 px-4 py-3 sm:px-6">
            <p className="text-base leading-6 text-parade-muted">{description}</p>
            <a href={`https://pci.jotform.com/form/${formId}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium text-parade-purple underline underline-offset-4">
              Store not loading? Open in a new tab
            </a>
          </div>
          {/* Keep a visited form mounted so changing tabs does not discard selections. */}
          {visited.has(index) && <LemonteesForm formId={formId} title={title} />}
        </section>
      ))}
    </div>
  );
}
