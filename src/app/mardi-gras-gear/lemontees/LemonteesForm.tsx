"use client";

import { useEffect, useRef, useState } from "react";

const formOrigin = "https://pci.jotform.com";

export function LemonteesForm({ formId, title }: { formId: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(760);

  useEffect(() => {
    function receiveHeight(event: MessageEvent) {
      if (event.origin !== formOrigin || event.source !== frame.current?.contentWindow || typeof event.data !== "string") return;

      // Use only Jotform’s documented-in-the-embed height message. Leave all checkout interactions in the frame.
      const [action, pixels, senderId] = event.data.split(":");
      if (action !== "setHeight" || senderId !== formId || !/^\d{1,5}$/.test(pixels)) return;

      const nextHeight = Number(pixels);
      if (nextHeight >= 280 && nextHeight <= 30000) setHeight(nextHeight);
    }

    window.addEventListener("message", receiveHeight);
    return () => window.removeEventListener("message", receiveHeight);
  }, [formId]);

  return (
    <iframe
      ref={frame}
      id={`JotFormIFrame-${formId}`}
      title={`${title} order form`}
      src={`${formOrigin}/form/${formId}?isIframeEmbed=1`}
      allow={`payment ${formOrigin}`}
      loading="lazy"
      referrerPolicy="strict-origin"
      height={height}
      className="block w-full border-0 bg-white"
    />
  );
}
