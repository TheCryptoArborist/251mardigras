"use client";

import { useEffect } from "react";
import { MG251_SOCIAL_LINKS } from "@/lib/social-links";
import { clickKey, pageCategory } from "@/lib/social-clicks";

export function SocialClickTracker() {
  useEffect(() => {
    const profiles = MG251_SOCIAL_LINKS.map(link => ({ url: new URL(link.href).href, name: link.label }));
    function record(event: MouseEvent) {
      if (!(event.target instanceof Element) || event.button > 1) return;
      const target = event.target.closest<HTMLElement>("a[href],button[data-social-action]");
      if (!target) return;
      let destination = target.dataset.socialAction;
      if (target instanceof HTMLAnchorElement) {
        destination = target.origin === location.origin && target.pathname === "/news"
          ? "News" : profiles.find(item => item.url === target.href)?.name;
      }
      if (!destination) return;
      const section = target.closest<HTMLElement>("[data-social-section]")?.dataset.socialSection;
      const placement = section ?? (target.closest("header") ? "header" : target.closest("footer") ? "footer" : "content");
      const key = clickKey(pageCategory(location.pathname), placement, destination);
      if (!key) return;
      // Never block navigation, even when the counter is offline.
      void fetch("/api/social-clicks", {
        method: "POST", body: key, keepalive: true, credentials: "omit", referrerPolicy: "no-referrer"
      }).catch(() => undefined);
    }
    document.addEventListener("click", record, true);
    document.addEventListener("auxclick", record, true);
    return () => {
      document.removeEventListener("click", record, true);
      document.removeEventListener("auxclick", record, true);
    };
  }, []);
  return null;
}
