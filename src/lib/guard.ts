import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { jsonWithCors } from "@/lib/cors";

export type Member = { id: string; role: string; name: string | null };

/**
 * For routes that create community content: the signed-in member, or an
 * error response if signed out (401), suspended (403), or not yet through
 * onboarding (403: guidelines not accepted). Read from the database, so it
 * takes effect even on sessions issued earlier.
 */
export async function requireActiveMember(
  req: Request
): Promise<Member | Response> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return jsonWithCors(req, { error: "Unauthorized" }, { status: 401 });
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      name: true,
      suspendedAt: true,
      guidelinesAcceptedAt: true,
    },
  });
  if (!user) {
    return jsonWithCors(req, { error: "Unauthorized" }, { status: 401 });
  }
  if (user.suspendedAt) {
    return jsonWithCors(
      req,
      { error: "Your account is suspended. Contact support if you think this is a mistake." },
      { status: 403 }
    );
  }
  if (!user.guidelinesAcceptedAt) {
    return jsonWithCors(
      req,
      { error: "Finish setting up your account (accept the community guidelines) first." },
      { status: 403 }
    );
  }
  return { id: user.id, role: user.role, name: user.name };
}

const WINDOW_MS = 10 * 60 * 1000;
const LIMITS = { post: 5, comment: 30, report: 10 } as const;

/**
 * Simple rate limit counted from the database (works across containers):
 * at most LIMITS[kind] items per member in the last 10 minutes. Admins are
 * exempt. Returns a 429 response when over the limit, otherwise null.
 */
export async function rateLimited(
  req: Request,
  member: Member,
  kind: keyof typeof LIMITS
): Promise<Response | null> {
  if (member.role === "admin") return null;
  const since = new Date(Date.now() - WINDOW_MS);
  const where = { createdAt: { gte: since } };
  const count =
    kind === "post"
      ? await prisma.post.count({ where: { ...where, userId: member.id } })
      : kind === "comment"
        ? await prisma.comment.count({ where: { ...where, userId: member.id } })
        : await prisma.report.count({ where: { ...where, reporterId: member.id } });

  if (count >= LIMITS[kind]) {
    return jsonWithCors(
      req,
      { error: "You're posting too fast. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }
  return null;
}

/**
 * True only for a current, non-suspended admin. Reads the database rather
 * than the session token, so demotions and suspensions apply immediately.
 */
export async function isActiveAdmin(userId: string | null | undefined): Promise<boolean> {
  if (!userId) return false;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, suspendedAt: true },
  });
  return user?.role === "admin" && !user.suspendedAt;
}
