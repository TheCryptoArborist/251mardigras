"use client";

import Script from "next/script";
import { useRef, useState } from "react";

const storeId = "125710814";
const containerId = `my-store-${storeId}`;

type EcwidWindow = Window & {
  xProductBrowser?: (container: string) => void;
};

export function PopsMidtownStore() {
  const initialized = useRef(false);
  const [unavailable, setUnavailable] = useState(false);

  function startStore() {
    const load = (window as EcwidWindow).xProductBrowser;
    if (!load) {
      setUnavailable(true);
      return;
    }
    if (!initialized.current) {
      initialized.current = true;
      try {
        load(`id=${containerId}`);
      } catch {
        setUnavailable(true);
      }
    }
  }

  return (
    <div className="min-w-0 px-3 py-4 sm:px-5">
      {unavailable && <p role="status" className="p-3 text-parade-muted">The storefront couldn’t load here. Use the link above to shop directly with Pop’s Midtown.</p>}
      <div id={containerId} />
      <Script
        id="pops-midtown-ecwid"
        src={`https://app.ecwid.com/script.js?${storeId}&data_platform=code`}
        strategy="afterInteractive"
        data-cfasync="false"
        onReady={startStore}
        onError={() => setUnavailable(true)}
      />
    </div>
  );
}
