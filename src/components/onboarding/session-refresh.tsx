"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";

/**
 * Re-issues the session token from the database, then navigates away.
 * Used when the database says onboarding is done but the token doesn't yet.
 */
export function SessionRefresh({ to }: { to: string }) {
  const { status, update } = useSession();
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // update() is a no-op while the session is still loading.
    if (status === "loading" || started.current) return;
    started.current = true;

    // Passing data makes Auth.js POST with trigger "update"; a bare update()
    // only re-reads the existing token.
    void update({ refresh: true }).then((session) => {
      if (session?.user?.onboarded) {
        // Full navigation so the proxy sees the new cookie.
        window.location.replace(to);
      } else {
        setFailed(true);
      }
    });
  }, [status, update, to]);

  return (
    <p className="p-10 text-center text-sm text-muted-foreground">
      {failed ? (
        <>
          We couldn&apos;t refresh your session.{" "}
          <a href="/login" className="text-primary hover:underline">
            Sign in again
          </a>
          .
        </>
      ) : (
        "Loading your account…"
      )}
    </p>
  );
}
