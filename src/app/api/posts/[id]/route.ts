import { auth } from "@/auth";
import { isActiveAdmin } from "@/lib/guard";
import { prisma } from "@/lib/db";
import { jsonWithCors, preflight } from "@/lib/cors";

export function OPTIONS(req: Request) {
  return preflight(req);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return jsonWithCors(req, { error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const post = await prisma.post.findUnique({ where: { id } });
  const isAdmin = await isActiveAdmin(session.user.id);
  if (!post || (post.userId !== userId && !isAdmin)) {
    return jsonWithCors(req, { error: "Not found" }, { status: 404 });
  }
  // Its comments, votes and reports are deleted with it (cascade).
  await prisma.post.delete({ where: { id } });
  return jsonWithCors(req, { ok: true });
}
