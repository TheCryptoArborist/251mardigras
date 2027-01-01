import { writeFileSync } from "node:fs";
import sitemap from "../src/app/sitemap";
import { SITE_URL } from "../src/lib/seo";

// Serve a static file from the CDN independently of the Next.js XML route.
const urls = [...new Set(sitemap().map(({ url }) => url))];
for (const url of urls) {
  if (new URL(url).origin !== SITE_URL || /\s/.test(url)) {
    throw new Error("Invalid public sitemap URL: " + url);
  }
}
if (!urls.includes(SITE_URL + "/")) throw new Error("Missing sitemap homepage");
writeFileSync("public/sitemap.txt", urls.join("\n") + "\n", "utf8");
