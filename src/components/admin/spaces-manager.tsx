"use client";

import { useState } from "react";
import { Icon } from "@iconify/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionCard } from "@/components/shared/section-card";
import { apiFetch } from "@/lib/api";
import { SPACE_TONES, toneClasses } from "@/lib/space-tones";
import { cn } from "@/lib/utils";
import {
  formatMembers,
  useSpaces,
  type Space,
} from "@/components/community/use-spaces";

const selectClass =
  "rounded-md border border-input bg-transparent px-2 py-1.5 text-sm text-foreground outline-none focus-visible:border-ring dark:bg-input/30";

/** Admin: create, rename, describe and archive community spaces. */
export function SpacesManager() {
  const { spaces, loading, refresh } = useSpaces({ includeArchived: true });
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("mdi:forum-outline");
  const [tone, setTone] = useState<string>("primary");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await apiFetch("/api/spaces", {
      method: "POST",
      body: JSON.stringify({ name, description, icon, tone }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not create the space.");
      return;
    }
    setName("");
    setDescription("");
    await refresh();
  }

  async function update(key: string, data: Record<string, unknown>) {
    const res = await apiFetch(`/api/spaces/${encodeURIComponent(key)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? "Could not update the space.");
    }
    await refresh();
  }

  return (
    <SectionCard title="Community Spaces">
      <form onSubmit={create} className="mb-4 grid gap-2 sm:grid-cols-12">
        <Input
          className="sm:col-span-3"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New space name"
          aria-label="New space name"
        />
        <Input
          className="sm:col-span-4"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description"
          aria-label="Description"
        />
        <Input
          className="sm:col-span-2"
          value={icon}
          onChange={(e) => setIcon(e.target.value)}
          placeholder="mdi:icon-name"
          aria-label="Icon"
        />
        <select
          className={cn(selectClass, "sm:col-span-1")}
          value={tone}
          onChange={(e) => setTone(e.target.value)}
          aria-label="Colour"
        >
          {SPACE_TONES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <Button
          type="submit"
          className="sm:col-span-2"
          disabled={saving || !name.trim()}
        >
          {saving ? "Adding…" : "Add space"}
        </Button>
      </form>

      {error ? (
        <p className="mb-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="py-6 text-center text-xs text-muted-foreground">Loading…</p>
      ) : (
        <ul className="divide-y divide-border">
          {spaces.map((s) => (
            <SpaceRow key={s.key} space={s} onSave={update} />
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

function SpaceRow({
  space,
  onSave,
}: {
  space: Space;
  onSave: (key: string, data: Record<string, unknown>) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(space.name);
  const [description, setDescription] = useState(space.description ?? "");

  return (
    <li
      className={cn(
        "flex flex-wrap items-center gap-3 py-2.5",
        space.archived && "opacity-60"
      )}
    >
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          toneClasses[space.tone] ?? toneClasses.primary
        )}
      >
        <Icon icon={space.icon} className="size-4" />
      </span>

      {editing ? (
        <div className="flex min-w-0 flex-1 flex-wrap gap-2">
          <Input
            className="h-8 w-40"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Space name"
          />
          <Input
            className="h-8 min-w-48 flex-1"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-label="Space description"
          />
        </div>
      ) : (
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">
            {space.name}
            {space.archived ? (
              <span className="ml-2 text-xs text-muted-foreground">(archived)</span>
            ) : null}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {formatMembers(space.memberCount)} · {space.postCount}{" "}
            {space.postCount === 1 ? "post" : "posts"}
            {space.description ? ` · ${space.description}` : ""}
          </p>
        </div>
      )}

      <div className="flex shrink-0 gap-1.5">
        {editing ? (
          <>
            <Button
              size="sm"
              onClick={() => {
                void onSave(space.key, { name, description });
                setEditing(false);
              }}
            >
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              Edit
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void onSave(space.key, { archived: !space.archived })}
            >
              {space.archived ? "Restore" : "Archive"}
            </Button>
          </>
        )}
      </div>
    </li>
  );
}
