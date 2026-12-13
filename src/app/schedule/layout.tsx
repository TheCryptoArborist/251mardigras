import type { ReactNode } from "react";
import { breadcrumbJsonLd, jsonLdScript } from "@/lib/seo";

export default function ScheduleLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Schedule", path: "/schedule" }]))} />
      {children}
    </>
  );
}
