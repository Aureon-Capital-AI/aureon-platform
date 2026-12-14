/** Small helpers for showing the signed-in user consistently across the shell. */

export function initialsOf(
  name?: string | null,
  email?: string | null
): string {
  const src = (name?.trim() || email?.split("@")[0] || "").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return (src.slice(0, 2) || "AC").toUpperCase();
}

export function roleLabel(role?: string | null): string {
  if (!role) return "Member";
  return role.charAt(0).toUpperCase() + role.slice(1);
}

/**
 * The name other members see. Never falls back to an email address, so
 * members' emails aren't exposed in public feeds.
 */
export function publicName(user: {
  name?: string | null;
  handle?: string | null;
}): string {
  return user.name?.trim() || (user.handle ? `@${user.handle}` : "Member");
}
