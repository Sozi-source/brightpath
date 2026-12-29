import type { MetadataRoute } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

const INDEXABLE_CATEGORY_TYPES = [
  "lecture_notes",
  "business_plan",
  "research_project",
  "past_paper",
  "technical_project",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/projects`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...INDEXABLE_CATEGORY_TYPES.map((type) => ({
      url: `${SITE_URL}/projects?type=${type}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.85,
    })),
    {
      url: `${SITE_URL}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/returns`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  try {
    const adminClient = createAdminClient();
    const { data: publishedProjects } = await adminClient
      .from("projects")
      .select("id, created_at")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(1000);

    const projectRoutes: MetadataRoute.Sitemap = (publishedProjects || []).map((project) => ({
      url: `${SITE_URL}/projects/${project.id}`,
      lastModified: project.created_at ? new Date(project.created_at) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticRoutes, ...projectRoutes];
  } catch {
    return staticRoutes;
  }
}
