"use client";

import { useState } from "react";
import { Icon } from "@iconify/react";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { toneClasses } from "@/lib/space-tones";
import { LiveFeed } from "./live-feed";
import { TrendingPosts } from "./trending-posts";
import { formatMembers, useSpaces } from "./use-spaces";
import { cn } from "@/lib/utils";

export function CommunityBrowser() {
  const { spaces, loading, setJoined } = useSpaces();
  const [selected, setSelected] = useState<string>("all");
  const current = spaces.find((s) => s.key === selected);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="flex flex-col gap-4 lg:col-span-4 xl:col-span-3">
        <SectionCard title="Spaces">
          <p className="mb-3 -mt-1 text-xs text-muted-foreground">
            Pick a space to see and post in its feed.
          </p>
          <ul className="space-y-1.5">
            <li>
              <button
                type="button"
                onClick={() => setSelected("all")}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors",
                  selected === "all"
                    ? "bg-primary/10 ring-1 ring-primary/30"
                    : "hover:bg-accent"
                )}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                  <Icon icon="mdi:earth" className="size-4" />
                </span>
                <span className="text-sm font-medium text-foreground">
                  All Spaces
                </span>
              </button>
            </li>
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <li
                    key={i}
                    className="h-11 animate-pulse rounded-lg bg-secondary/40"
                  />
                ))
              : spaces.map((s) => (
                  <li key={s.key}>
                    <button
                      type="button"
                      onClick={() => setSelected(s.key)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors",
                        selected === s.key
                          ? "bg-primary/10 ring-1 ring-primary/30"
                          : "hover:bg-accent"
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-full",
                          toneClasses[s.tone] ?? toneClasses.primary
                        )}
                      >
                        <Icon icon={s.icon} className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {s.name}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {formatMembers(s.memberCount)}
                        </span>
                      </span>
                      {s.joined ? (
                        <Icon
                          icon="mdi:check-circle"
                          className="size-4 shrink-0 text-primary"
                          aria-label="Joined"
                        />
                      ) : (
                        <Icon
                          icon="mdi:chevron-right"
                          className="size-4 shrink-0 text-muted-foreground"
                        />
                      )}
                    </button>
                  </li>
                ))}
          </ul>
        </SectionCard>
        <TrendingPosts spaces={spaces} onOpenSpace={setSelected} />
      </div>

      <div className="flex flex-col gap-4 lg:col-span-8 xl:col-span-9">
        {current ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-full",
                toneClasses[current.tone] ?? toneClasses.primary
              )}
            >
              <Icon icon={current.icon} className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-foreground">
                {current.name}
              </h2>
              <p className="text-xs text-muted-foreground">
                {current.description ? `${current.description} · ` : ""}
                {formatMembers(current.memberCount)}
              </p>
            </div>
            <Button
              size="sm"
              variant={current.joined ? "outline" : "default"}
              onClick={() => void setJoined(current.key, !current.joined)}
            >
              {current.joined ? "Leave" : "Join space"}
            </Button>
          </div>
        ) : null}
        <LiveFeed
          spaces={spaces}
          filterCommunity={selected === "all" ? undefined : selected}
        />
      </div>
    </div>
  );
}
