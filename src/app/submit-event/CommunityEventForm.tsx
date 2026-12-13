"use client";

import { useEffect, useRef, useState } from "react";
import { COMMUNITY_EVENT_SUBMISSION_FORM_URL } from "@/lib/community-events";

const formUrl = new URL(COMMUNITY_EVENT_SUBMISSION_FORM_URL);
const formId = formUrl.pathname.split("/").at(-1);
const submissionOrigin = "https://submit.jotform.com";

export function CommunityEventForm() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(920);

  useEffect(() => {
    function receiveHeight(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || typeof event.data !== "string") return;
      if (event.origin !== formUrl.origin && event.origin !== submissionOrigin) return;
      const [action, pixels, senderId] = event.data.split(":");
      if (action !== "setHeight" || (senderId && senderId !== formId) || !/^\d{1,5}$/.test(pixels)) return;
      const nextHeight = Number(pixels);
      if (nextHeight >= 280 && nextHeight <= 30000) setHeight(nextHeight);
    }

    window.addEventListener("message", receiveHeight);
    return () => window.removeEventListener("message", receiveHeight);
  }, []);

  return (
    <iframe
      ref={frame}
      id={`JotFormIFrame-${formId}`}
      title="Community Mardi Gras Event Submission"
      src={`${formUrl.href}?isIframeEmbed=1`}
      height={height}
      loading="lazy"
      referrerPolicy="strict-origin"
      className="block w-full rounded-2xl border-0 bg-[#24103D] shadow-civic"
    />
  );
}
