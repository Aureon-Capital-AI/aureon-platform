import { prisma } from "@/lib/db";

/** Handles are 3-20 chars: lowercase letters, numbers and underscores. */
export const HANDLE_RE = /^[a-z0-9_]{3,20}$/;

/** Strip a leading "@" and lowercase. */
export function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

/**
 * Validate a handle for `userId`. Returns an error message, or null if the
 * handle is well-formed and not taken by someone else.
 */
export async function handleError(
  handle: string,
  userId: string
): Promise<string | null> {
  if (!HANDLE_RE.test(handle)) {
    return "Handles are 3–20 characters: letters, numbers and underscores.";
  }
  const owner = await prisma.user.findUnique({
    where: { handle },
    select: { id: true },
  });
  if (owner && owner.id !== userId) {
    return "That handle is already taken.";
  }
  return null;
}

/** A free handle suggestion based on a name or email, e.g. "jane_doe2". */
export async function suggestHandle(seed: string): Promise<string> {
  const base =
    normalizeHandle(seed.split("@")[0])
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 16) || "trader";
  const padded = base.length < 3 ? `${base}_trader`.slice(0, 16) : base;

  for (let i = 0; i < 20; i++) {
    const candidate = i === 0 ? padded : `${padded}${i + 1}`;
    const taken = await prisma.user.findUnique({
      where: { handle: candidate },
      select: { id: true },
    });
    if (!taken) return candidate;
  }
  return `${padded}${Math.floor(Math.random() * 9000 + 1000)}`;
}

/** True for a Prisma unique-constraint violation on the handle column. */
export function isHandleConflict(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const e = err as { code?: unknown; meta?: { target?: unknown } };
  if (e.code !== "P2002") return false;
  const target = e.meta?.target;
  // Older/newer Prisma versions report the target differently; any unique
  // violation on User during a handle update is the handle.
  return target === undefined || JSON.stringify(target).includes("handle");
}
