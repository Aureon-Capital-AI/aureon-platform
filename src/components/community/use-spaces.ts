"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export type Space = {
  key: string;
  name: string;
  description: string | null;
  icon: string;
  tone: string;
  sortOrder: number;
  archived: boolean;
  memberCount: number;
  postCount: number;
  joined: boolean;
};

export function formatMembers(n: number): string {
  if (n === 1) return "1 member";
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K members`;
  return `${n} members`;
}

/**
 * Loads community spaces from the API and offers join/leave.
 * `includeArchived` is honoured for admins only (the API ignores it otherwise).
 */
export function useSpaces({
  enabled = true,
  includeArchived = false,
}: { enabled?: boolean; includeArchived?: boolean } = {}) {
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [loading, setLoading] = useState(enabled);

  const refresh = useCallback(async () => {
    const res = await apiFetch(`/api/spaces${includeArchived ? "?all=1" : ""}`);
    if (res.ok) {
      const data = (await res.json()) as { spaces: Space[] };
      setSpaces(data.spaces);
    }
    setLoading(false);
  }, [includeArchived]);

  useEffect(() => {
    if (!enabled) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [enabled, refresh]);

  const setJoined = useCallback(async (key: string, join: boolean) => {
    // optimistic
    setSpaces((prev) =>
      prev.map((s) =>
        s.key === key
          ? { ...s, joined: join, memberCount: s.memberCount + (join ? 1 : -1) }
          : s
      )
    );
    const res = await apiFetch(`/api/spaces/${encodeURIComponent(key)}/membership`, {
      method: join ? "POST" : "DELETE",
    });
    if (res.ok) {
      const data = (await res.json()) as { joined: boolean; memberCount: number };
      setSpaces((prev) =>
        prev.map((s) =>
          s.key === key
            ? { ...s, joined: data.joined, memberCount: data.memberCount }
            : s
        )
      );
    }
  }, []);

  return { spaces, loading, refresh, setJoined };
}
