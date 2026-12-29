import type { MetadataRoute } from "next";
import { fetchPublishedGitHubReleases } from "@/lib/github-releases";
import { canonicalUrl } from "@/lib/seo";
import { GITHUB_OWNER, GITHUB_REPO, GITHUB_REPO_URL } from "@/lib/site";

export const revalidate = 300;

function parseDateOrFallback(raw: string | undefined, fallback: string): Date {
  if (raw) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date(fallback);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const liveReleases = await fetchPublishedGitHubReleases({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    repoUrl: GITHUB_REPO_URL,
    revalidateSeconds: 300,
  });

  const releaseDate = parseDateOrFallback(
    liveReleases[0]?.publishedDate,
    "2026-12-27",
  );

  return [
    {
      url: canonicalUrl("/"),
      lastModified: new Date("2026-12-29"),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: canonicalUrl("/download"),
      lastModified: releaseDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: canonicalUrl("/whats-new"),
      lastModified: releaseDate,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: canonicalUrl("/support"),
      lastModified: new Date("2026-12-29"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: canonicalUrl("/privacy"),
      lastModified: new Date("2026-12-27"),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: canonicalUrl("/terms"),
      lastModified: new Date("2026-12-25"),
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];
}
