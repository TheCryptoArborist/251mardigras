"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { FACEBOOK_PAGE } from "@/lib/social-links";

export function FacebookTimeline({ expanded = false }: { expanded?: boolean }) {
  const [open, setOpen] = useState(expanded);
  const [width, setWidth] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || !box.current) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.min(500, Math.floor(entry.contentRect.width)));
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [open]);

  const params = new URLSearchParams({
    href: FACEBOOK_PAGE, tabs: "timeline", width: String(width), height: "540",
    small_header: "true", hide_cover: "false", show_facepile: "false", adapt_container_width: "true"
  });

  return (
    <>
      {!expanded && (
        <button type="button" aria-expanded={open} aria-controls="facebook-timeline"
          data-social-action={open ? undefined : "Timeline"}
          onClick={() => setOpen(!open)}
          className="inline-flex min-h-11 items-center justify-self-start gap-2 rounded-lg text-sm font-bold text-parade-purple hover:underline focus-visible:outline-offset-4">
          {open ? "Hide Facebook timeline" : "View Facebook timeline here"}
          <ChevronDown aria-hidden="true" className={open ? "h-4 w-4 rotate-180" : "h-4 w-4"} />
        </button>
      )}
      <div id="facebook-timeline" hidden={!open} ref={box} className="col-span-full mx-auto w-full max-w-[500px]">
        {open && <>
          <p className="mb-3 text-sm leading-5 text-parade-muted">If the timeline doesn’t appear, use the Facebook link above to read the posts directly.</p>
          {width >= 180 && <iframe
            title="Mardi Gras – Mobile, Alabama Facebook timeline"
            src={"https://www.facebook.com/plugins/page.php?" + params.toString()}
            width={width} height="540" loading="lazy" referrerPolicy="no-referrer"
            className="block w-full rounded-xl border border-parade-purple/15 bg-white"
          />}
        </>}
      </div>
    </>
  );
}
