"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Icon } from "@iconify/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import { toneClasses } from "@/lib/space-tones";
import {
  COMMUNITY_GUIDELINES,
  RISK_DISCLAIMER,
} from "@/lib/community-guidelines";
import { cn } from "@/lib/utils";
import { formatMembers, type Space } from "@/components/community/use-spaces";

function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
        <span className="flex size-6 items-center justify-center rounded-full bg-primary/15 text-xs text-primary">
          {n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function OnboardingForm({
  initialHandle,
  spaces,
}: {
  initialHandle: string;
  spaces: Space[];
}) {
  const { update } = useSession();
  const [handle, setHandle] = useState(initialHandle);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(spaces.filter((s) => s.joined).map((s) => s.key))
  );
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function toggle(key: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await apiFetch("/api/onboarding", {
      method: "POST",
      body: JSON.stringify({
        handle,
        spaces: [...selected],
        acceptGuidelines: accepted,
      }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Something went wrong. Please try again.");
      setSaving(false);
      return;
    }
    // Refresh the session token (passing data makes Auth.js run the jwt
    // callback with trigger "update"), then do a full load so the proxy sees it.
    await update({ refresh: true });
    window.location.replace("/community");
  }

  const ready = handle.trim().length >= 3 && selected.size > 0 && accepted;

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-4">
      <Step n={1} title="Choose your handle">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">@</span>
          <Input
            value={handle}
            onChange={(e) => setHandle(e.target.value.toLowerCase())}
            maxLength={20}
            aria-label="Handle"
            className="max-w-xs"
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          3–20 characters: letters, numbers and underscores. This is how other
          members see you.
        </p>
      </Step>

      <Step n={2} title="Join spaces">
        <p className="-mt-1 mb-3 text-xs text-muted-foreground">
          Pick at least one. You can join or leave spaces any time.
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {spaces.map((s) => {
            const on = selected.has(s.key);
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(s.key)}
                className={cn(
                  "flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
                  on
                    ? "border-primary/50 bg-primary/10"
                    : "border-border hover:bg-accent"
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
                  <span className="block text-sm font-medium text-foreground">
                    {s.name}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {s.description ?? formatMembers(s.memberCount)}
                  </span>
                </span>
                <Icon
                  icon={on ? "mdi:check-circle" : "mdi:plus-circle-outline"}
                  className={cn(
                    "size-5 shrink-0",
                    on ? "text-primary" : "text-muted-foreground"
                  )}
                />
              </button>
            );
          })}
        </div>
      </Step>

      <Step n={3} title="Community guidelines">
        <ul className="space-y-2">
          {COMMUNITY_GUIDELINES.map((g) => (
            <li key={g.title} className="text-sm">
              <span className="font-medium text-foreground">{g.title}.</span>{" "}
              <span className="text-muted-foreground">{g.body}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-foreground/90">
          <Icon
            icon="mdi:alert-outline"
            className="mr-1 inline size-4 align-text-bottom text-amber-400"
          />
          {RISK_DISCLAIMER}
        </p>
        <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-foreground">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5 size-4 accent-[var(--primary)]"
          />
          I agree to the community guidelines and understand that nothing
          here is financial advice.
        </label>
      </Step>

      {error ? (
        <p className="flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <Icon icon="mdi:alert-circle-outline" className="size-4 shrink-0" />
          {error}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={!ready || saving}>
        {saving ? "Setting up…" : "Enter the community"}
      </Button>
    </form>
  );
}
