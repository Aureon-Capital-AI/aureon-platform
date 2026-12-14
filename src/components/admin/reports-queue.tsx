"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SectionCard } from "@/components/shared/section-card";
import { apiFetch } from "@/lib/api";

type Report = {
  id: string;
  reason: string;
  createdAt: string;
  reporter: string;
  kind: "post" | "comment";
  title: string | null;
  body: string;
  space: string | null;
  author: { id: string; name: string; suspended: boolean } | null;
};

/** Admin: review reported posts and comments. */
export function ReportsQueue() {
  const [items, setItems] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await apiFetch("/api/admin/reports");
      if (res.ok) {
        const data = (await res.json()) as { reports: Report[] };
        setItems(data.reports);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, []);

  async function resolve(r: Report, action: "dismiss" | "remove") {
    if (
      action === "remove" &&
      !window.confirm(`Delete this ${r.kind}? This can't be undone.`)
    ) {
      return;
    }
    setBusyId(r.id);
    const res = await apiFetch(`/api/admin/reports/${r.id}`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    });
    setBusyId(null);
    if (res.ok) {
      // Removing content closes every report about it, so reload.
      if (action === "remove") await load();
      else setItems((prev) => prev.filter((x) => x.id !== r.id));
    }
  }

  async function suspendAuthor(r: Report) {
    if (!r.author) return;
    if (
      !window.confirm(
        `Suspend ${r.author.name}? They won't be able to sign in, post, comment or vote until restored.`
      )
    ) {
      return;
    }
    setBusyId(r.id);
    await apiFetch(`/api/admin/users/${r.author.id}`, {
      method: "PATCH",
      body: JSON.stringify({ suspended: true, reason: `Reported: ${r.reason}` }),
    });
    setBusyId(null);
    await load();
  }

  return (
    <SectionCard title={`Reported Content${items.length ? ` (${items.length})` : ""}`}>
      {loading ? (
        <p className="py-6 text-center text-xs text-muted-foreground">Loading…</p>
      ) : items.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">
          No open reports.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((r) => (
            <li key={r.id} className="py-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <Badge
                  variant="outline"
                  className="border-destructive/30 bg-destructive/10 text-destructive"
                >
                  {r.reason}
                </Badge>
                <span>
                  {r.kind} by{" "}
                  <span className="text-foreground">{r.author?.name ?? "deleted user"}</span>
                  {r.author?.suspended ? " (suspended)" : ""}
                </span>
                <span>· reported by {r.reporter}</span>
                <span>· {new Date(r.createdAt).toLocaleString()}</span>
              </div>
              {r.title ? (
                <p className="mt-1.5 text-sm font-medium text-foreground">{r.title}</p>
              ) : null}
              <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">
                {r.body}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-7 px-2.5 text-xs"
                  disabled={busyId === r.id}
                  onClick={() => void resolve(r, "remove")}
                >
                  Delete {r.kind}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-xs"
                  disabled={busyId === r.id}
                  onClick={() => void resolve(r, "dismiss")}
                >
                  Dismiss
                </Button>
                {r.author && !r.author.suspended ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2.5 text-xs"
                    disabled={busyId === r.id}
                    onClick={() => void suspendAuthor(r)}
                  >
                    Suspend author
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
