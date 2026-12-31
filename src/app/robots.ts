import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/projects",
          "/projects/",
          "/privacy",
          "/returns",
          "/terms",
          "/api/projects/*/cover",
          "/api/projects/*/thumbnail",
        ],
        disallow: [
          "/admin",
          "/checkout",
          "/studio",
          "/library",
          "/supervisor",
          "/api/",
          "/login",
          "/signup",
          "/reset-password",
          "/learn",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
