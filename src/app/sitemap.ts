import type { MetadataRoute } from "next";

import { athletePublicationReady, athletePath } from "@/config/giovani-atleti";
import { oczConfig, oczPath } from "@/config/ocz";
import { toAbsoluteUrl } from "@/config/seo";
import { getPublishedBlogPosts } from "@/lib/blog/blog-content";
import { editorialDateToIso } from "@/lib/blog/blog-date";

const staticRoutes = [
  "",
  "/chi-sono",
  "/coaching",
  "/percorsi",
  "/coaching/stress-lavorativo",
  "/coaching/overthinking",
  "/coaching/autostima-e-fiducia",
  "/coaching/blocco-e-primo-passo",
  "/coaching/responsabilita-e-controllo",
  "/coaching/mental-coaching-sportivo",
  "/coaching/cosa-fa-un-mental-coach",
  "/coaching/mental-coach-frascati",
  "/ebook",
  "/inizia-da-qui",
  "/passo",
  "/confronto",
  "/contatti",
  "/blog",
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPublishedBlogPosts();
  const routes: string[] = athletePublicationReady ? [...staticRoutes, athletePath] : [...staticRoutes];
  if (oczConfig.published) routes.push(oczPath, oczConfig.course.path);
  const staticEntries = routes.map((route) => ({
    url: toAbsoluteUrl(route === "" ? "/" : route),
  }));
  const blogEntries = posts.map((post) => ({
    url: toAbsoluteUrl(`/blog/${post.slug}`),
    ...(post.updatedAt ? { lastModified: editorialDateToIso(post.updatedAt) } : {}),
  }));

  return [...staticEntries, ...blogEntries];
}
