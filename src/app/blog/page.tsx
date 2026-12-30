import type { Metadata } from "next";

import { OczTeaser } from "@/components/ocz/ocz-teaser";
import { BlogCategoriesSection } from "@/components/sections/blog/blog-categories-section";
import { BlogEmptyState } from "@/components/sections/blog/blog-empty-state";
import { BlogHero } from "@/components/sections/blog/blog-hero";
import { BlogResourcesSection } from "@/components/sections/blog/blog-resources-section";
import { FeaturedPostSection } from "@/components/sections/blog/featured-post-section";
import { PostsGridSection } from "@/components/sections/blog/posts-grid-section";
import { getPublishedBlogPosts } from "@/lib/blog/blog-content";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "Blog",
  description:
    "Riflessioni concrete su fiducia, pressione, errore, lavoro, sport e piccoli passi possibili nella vita quotidiana.",
  path: "/blog",
});

export default async function BlogPage() {
  const posts = await getPublishedBlogPosts();
  const featuredPost = posts.find((post) => post.featured) ?? posts[0];
  const remainingPosts = featuredPost
    ? posts.filter((post) => post.slug !== featuredPost.slug)
    : [];
  const featuredLabel =
    featuredPost && featuredPost.featured ? "In evidenza" : "Ultimo articolo";

  return (
    <main id="main-content">
      <BlogHero hasPosts={posts.length > 0} />
      <OczTeaser placement="blog" />
      {featuredPost ? (
        <>
          <FeaturedPostSection label={featuredLabel} post={featuredPost} />
          <PostsGridSection posts={remainingPosts} />
        </>
      ) : (
        <BlogEmptyState />
      )}
      <BlogCategoriesSection />
      <BlogResourcesSection />
    </main>
  );
}
