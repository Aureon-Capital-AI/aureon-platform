import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { jsonWithCors, preflight } from "@/lib/cors";
import { handleError, isHandleConflict, normalizeHandle } from "@/lib/handles";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/**
 * Finish first-login onboarding: set a handle, join at least one space and
 * accept the community guidelines + risk disclaimer.
 */
export async function POST(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return jsonWithCors(req, { error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const handle =
    typeof body.handle === "string" ? normalizeHandle(body.handle) : "";
  const problem = await handleError(handle, userId);
  if (problem) {
    return jsonWithCors(req, { error: problem }, { status: 400 });
  }

  if (body.acceptGuidelines !== true) {
    return jsonWithCors(
      req,
      { error: "Please accept the community guidelines to continue." },
      { status: 400 }
    );
  }

  const keys = Array.isArray(body.spaces)
    ? body.spaces.filter((k): k is string => typeof k === "string")
    : [];
  const spaces = await prisma.space.findMany({
    where: { key: { in: keys }, archived: false },
    select: { id: true },
  });
  if (spaces.length === 0) {
    return jsonWithCors(
      req,
      { error: "Join at least one space to continue." },
      { status: 400 }
    );
  }

  const now = new Date();
  try {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { handle, onboardedAt: now, guidelinesAcceptedAt: now },
      }),
      prisma.spaceMember.createMany({
        data: spaces.map((s) => ({ spaceId: s.id, userId })),
        skipDuplicates: true,
      }),
    ]);
  } catch (err) {
    // Someone else claimed the handle between our check and the write.
    if (isHandleConflict(err)) {
      return jsonWithCors(
        req,
        { error: "That handle is already taken." },
        { status: 400 }
      );
    }
    throw err;
  }

  return jsonWithCors(req, { ok: true });
}
