"use client";

import { useState } from "react";
import { Icon } from "@iconify/react";
import { apiFetch } from "@/lib/api";
import { REPORT_REASONS } from "@/lib/report-reasons";
import { cn } from "@/lib/utils";

/** Flag icon that opens a reason picker and reports a post or comment. */
export function ReportButton({
  target,
  className,
}: {
  target: { postId: string } | { commentId: string };
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function send(reason: string) {
    setState("sending");
    const res = await apiFetch("/api/reports", {
      method: "POST",
      body: JSON.stringify({ ...target, reason }),
    });
    if (res.ok) {
      setState("done");
      setOpen(false);
      return;
    }
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setMessage(data.error ?? "Could not send the report.");
    setState("error");
  }

  if (state === "done") {
    return (
      <span className={cn("text-[11px] text-muted-foreground", className)}>
        Reported — thanks
      </span>
    );
  }

  return (
    <span className={cn("relative", className)}>
      <button
        type="button"
        aria-label="Report"
        title="Report"
        onClick={() => setOpen((v) => !v)}
        className="text-muted-foreground hover:text-bear"
      >
        <Icon icon="mdi:flag-outline" className="size-4" />
      </button>
      {open ? (
        <span className="absolute right-0 top-6 z-20 block w-48 rounded-lg border border-border bg-popover p-1.5 shadow-lg">
          <span className="block px-2 py-1 text-[11px] font-medium text-muted-foreground">
            Why are you reporting this?
          </span>
          {REPORT_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              disabled={state === "sending"}
              onClick={() => void send(r)}
              className="block w-full rounded-md px-2 py-1.5 text-left text-xs text-foreground hover:bg-accent"
            >
              {r}
            </button>
          ))}
          {message ? (
            <span className="block px-2 py-1 text-[11px] text-destructive">
              {message}
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
