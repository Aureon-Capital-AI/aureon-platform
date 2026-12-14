import { auth } from "@/auth";
import { isActiveAdmin } from "@/lib/guard";
import { prisma } from "@/lib/db";
import { jsonWithCors, preflight } from "@/lib/cors";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/**
 * Admin: resolve a report.
 * - action "dismiss": keep the content, close the report.
 * - action "remove": delete the reported post/comment. Its reports are
 *   deleted with it, so other members' reports of the same item close too.
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user || !(await isActiveAdmin(session.user.id))) {
    return jsonWithCors(req, { error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { action?: unknown };
  const action = body.action;
  if (action !== "dismiss" && action !== "remove") {
    return jsonWithCors(req, { error: "Unknown action." }, { status: 400 });
  }

  const report = await prisma.report.findUnique({ where: { id } });
  if (!report) {
    return jsonWithCors(req, { error: "Not found" }, { status: 404 });
  }

  if (action === "remove") {
    if (report.postId) {
      await prisma.post.deleteMany({ where: { id: report.postId } });
    } else if (report.commentId) {
      await prisma.comment.deleteMany({ where: { id: report.commentId } });
    }
    return jsonWithCors(req, { ok: true });
  }

  await prisma.report.update({
    where: { id },
    data: {
      status: "dismissed",
      resolvedById: session.user.id,
      resolvedAt: new Date(),
    },
  });
  return jsonWithCors(req, { ok: true });
}
