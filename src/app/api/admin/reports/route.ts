import { auth } from "@/auth";
import { isActiveAdmin } from "@/lib/guard";
import { prisma } from "@/lib/db";
import { jsonWithCors, preflight } from "@/lib/cors";
import { publicName } from "@/lib/user-display";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** Admin: open reports, oldest first, with the reported content. */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || !(await isActiveAdmin(session.user.id))) {
    return jsonWithCors(req, { error: "Forbidden" }, { status: 403 });
  }

  const reports = await prisma.report.findMany({
    where: { status: "open" },
    orderBy: { createdAt: "asc" },
    take: 50,
    include: {
      reporter: { select: { name: true, handle: true } },
      post: {
        select: {
          id: true,
          title: true,
          body: true,
          communityKey: true,
          user: { select: { id: true, name: true, handle: true, suspendedAt: true } },
        },
      },
      comment: {
        select: {
          id: true,
          body: true,
          user: { select: { id: true, name: true, handle: true, suspendedAt: true } },
        },
      },
    },
  });

  const shaped = reports.map((r) => {
    const author = r.post?.user ?? r.comment?.user ?? null;
    return {
      id: r.id,
      reason: r.reason,
      createdAt: r.createdAt,
      reporter: publicName(r.reporter),
      kind: r.post ? "post" : "comment",
      title: r.post?.title ?? null,
      body: r.post?.body ?? r.comment?.body ?? "",
      space: r.post?.communityKey ?? null,
      author: author
        ? {
            id: author.id,
            name: publicName(author),
            suspended: Boolean(author.suspendedAt),
          }
        : null,
    };
  });

  return jsonWithCors(req, { reports: shaped });
}
