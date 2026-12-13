import type { ReactNode } from "react";
import { breadcrumbJsonLd, createPageMetadata, jsonLdScript } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Mobile Mardi Gras Parking & Parade-Day Access",
  description: "Find downtown Mobile parking, accessible parade viewing, and official street closure and towing sources for Mardi Gras.",
  path: "/parking-access"
});

export default function ParkingAccessLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Parking & Access", path: "/parking-access" }]))} />
      {children}
    </>
  );
}
