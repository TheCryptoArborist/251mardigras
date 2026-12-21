import type { MetadataRoute } from "next";
import { absoluteUrl, SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        // Allow public event artwork and countdown previews while blocking other API routes.
        allow: ["/", "/api/countdown-card", "/api/events/*/share-card"],
        disallow: ["/admin", "/admin/", "/api", "/api/"]
      }
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: SITE_URL
  };
}
