import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://egamesbnsph.com";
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
