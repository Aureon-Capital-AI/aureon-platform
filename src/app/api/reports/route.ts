import { prisma } from "@/lib/db";
import { jsonWithCors, preflight } from "@/lib/cors";
import { rateLimited, requireActiveMember } from "@/lib/guard";
import { REPORT_REASONS } from "@/lib/report-reasons";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** Report a post or comment for admin review. */
export async function POST(req: Request) {
  const member = await requireActiveMember(req);
  if (member instanceof Response) return member;

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const postId = typeof body.postId === "string" ? body.postId : null;
  const commentId = typeof body.commentId === "string" ? body.commentId : null;
  const reason =
    typeof body.reason === "string" &&
    (REPORT_REASONS as readonly string[]).includes(body.reason)
      ? body.reason
      : null;

  if (!reason || (!postId && !commentId) || (postId && commentId)) {
    return jsonWithCors(
      req,
      { error: "Choose a reason and one post or comment to report." },
      { status: 400 }
    );
  }

  const target = postId
    ? await prisma.post.findUnique({ where: { id: postId }, select: { userId: true } })
    : await prisma.comment.findUnique({
        where: { id: commentId! },
        select: { userId: true },
      });
  if (!target) {
    return jsonWithCors(req, { error: "Not found" }, { status: 404 });
  }
  if (target.userId === member.id) {
    return jsonWithCors(
      req,
      { error: "You can't report your own content." },
      { status: 400 }
    );
  }

  // One open report per member per item.
  const existing = await prisma.report.findFirst({
    where: { reporterId: member.id, postId, commentId, status: "open" },
    select: { id: true },
  });
  if (existing) {
    return jsonWithCors(req, { ok: true, alreadyReported: true });
  }

  const limited = await rateLimited(req, member, "report");
  if (limited) return limited;

  await prisma.report.create({
    data: { reporterId: member.id, postId, commentId, reason },
  });
  return jsonWithCors(req, { ok: true }, { status: 201 });
}
