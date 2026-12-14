"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Icon } from "@iconify/react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "done">("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("The passwords don't match.");
      return;
    }
    setState("saving");
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not reset your password.");
      setState("idle");
      return;
    }
    setState("done");
  }

  if (!token) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        This link is missing its token.{" "}
        <Link href="/forgot-password" className="text-primary hover:underline">
          Request a new one
        </Link>
        .
      </p>
    );
  }

  if (state === "done") {
    return (
      <div className="space-y-4 text-center">
        <p className="rounded-lg border border-primary/30 bg-primary/10 px-3 py-3 text-sm text-foreground">
          Your password has been changed.
        </p>
        <Link href="/login" className="text-sm font-medium text-primary hover:underline">
          Sign in with your new password
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3.5">
      {error ? (
        <p className="flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <Icon icon="mdi:alert-circle-outline" className="size-4 shrink-0" />
          {error}
        </p>
      ) : null}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-foreground">
          New password
        </label>
        <Input
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
        />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-medium text-foreground">
          Confirm new password
        </label>
        <Input
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </div>
      <Button type="submit" className="w-full" disabled={state === "saving"}>
        {state === "saving" ? "Saving…" : "Set new password"}
      </Button>
    </form>
  );
}
