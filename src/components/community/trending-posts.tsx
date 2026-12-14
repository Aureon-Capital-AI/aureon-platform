"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { SectionCard } from "@/components/shared/section-card";
import { apiFetch } from "@/lib/api";
import type { Space } from "./use-spaces";

type TrendingPost = {
  id: string;
  communityKey: string;
  title: string;
  votes: number;
  comments: number;
};

/** The past week's most-voted posts. Picking one opens its space. */
export function TrendingPosts({
  spaces,
  onOpenSpace,
}: {
  spaces: Space[];
  onOpenSpace: (key: string) => void;
}) {
  const [posts, setPosts] = useState<TrendingPost[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await apiFetch("/api/posts?sort=trending");
      const data = res.ok
        ? ((await res.json()) as { posts: TrendingPost[] })
        : { posts: [] };
      if (!cancelled) setPosts(data.posts);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const spaceName = (key: string) =>
    spaces.find((s) => s.key === key)?.name ?? key;

  return (
    <SectionCard title="Trending this week">
      {posts === null ? (
        <div className="space-y-2">
          <div className="h-10 animate-pulse rounded-lg bg-secondary/40" />
          <div className="h-10 animate-pulse rounded-lg bg-secondary/40" />
        </div>
      ) : posts.length === 0 ? (
        <p className="py-3 text-xs text-muted-foreground">
          Nothing trending yet. Popular posts from the past week show up here.
        </p>
      ) : (
        <ol className="space-y-1">
          {posts.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onOpenSpace(p.communityKey)}
                className="flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-accent"
              >
                <span className="mt-0.5 text-xs font-semibold text-primary">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-foreground">
                    {p.title}
                  </span>
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    {spaceName(p.communityKey)}
                    <span className="flex items-center gap-0.5">
                      <Icon icon="mdi:arrow-up-bold" className="size-3" />
                      {p.votes}
                    </span>
                    <span className="flex items-center gap-0.5">
                      <Icon icon="mdi:comment-outline" className="size-3" />
                      {p.comments}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </SectionCard>
  );
}
