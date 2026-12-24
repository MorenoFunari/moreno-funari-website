"use client";

import { useEffect, useRef } from "react";

import styles from "./article-engagement.module.css";

// SAE (Smart Article Engagement): ratings and moderated comments for an
// article, served from its own origin in a sandboxed iframe. The loader
// mounts the placeholder when it runs, so it is inserted again for each
// article (client-side navigation keeps the page). If SAE is down or the
// site is disabled, the frame stays hidden and the article is untouched.
export const saeOrigin = "https://sae-production.morenosolution.workers.dev";
const saeSite = "mf";

type ArticleEngagementProps = {
  slug: string;
};

export function ArticleEngagement({ slug }: ArticleEngagementProps) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const placeholder = host.current;
    if (!placeholder) return;
    const script = document.createElement("script");
    script.async = true;
    script.src = `${saeOrigin}/embed.js`;
    placeholder.after(script);
    return () => {
      script.remove();
      placeholder.replaceChildren();
      placeholder.removeAttribute("data-sae-ready");
    };
  }, [slug]);

  return (
    <section aria-label="Commenti all’articolo" className={styles.engagement}>
      <div
        data-sae-article={slug}
        data-sae-site={saeSite}
        key={slug}
        ref={host}
      />
    </section>
  );
}
