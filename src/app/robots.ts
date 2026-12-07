import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/utils/site-url";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/marketplace", "/midmen", "/listings/", "/vouches/"],
        disallow: ["/admin", "/dashboard", "/messages", "/transactions", "/api/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
