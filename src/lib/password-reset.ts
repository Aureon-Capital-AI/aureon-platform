import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";

export const RESET_TTL_MS = 60 * 60 * 1000; // links work for 1 hour
const MAX_REQUESTS_PER_HOUR = 3;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Create a one-time reset token for `userId`. Returns the raw token (to put in
 * the emailed link), or null if the user already requested too many links in
 * the last hour.
 */
export async function createResetToken(userId: string): Promise<string | null> {
  const recent = await prisma.passwordResetToken.count({
    where: {
      userId,
      createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
    },
  });
  if (recent >= MAX_REQUESTS_PER_HOUR) return null;

  const token = randomBytes(32).toString("base64url");
  await prisma.passwordResetToken.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + RESET_TTL_MS),
    },
  });
  return token;
}

/** The public base URL for links in emails. */
export function appUrl(): string {
  return (process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/** A readable random temporary password, e.g. for admin resets. */
export function temporaryPassword(): string {
  return randomBytes(9).toString("base64url");
}
