import { auth } from "@/auth";
import { isActiveAdmin } from "@/lib/guard";
import { prisma } from "@/lib/db";
import { jsonWithCors, preflight } from "@/lib/cors";
import { SPACE_TONES } from "@/lib/spaces";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/**
 * Admin: rename, re-describe, reorder or archive/unarchive a space.
 * The key never changes, so existing posts stay attached.
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const session = await auth();
  if (!session?.user || !(await isActiveAdmin(session.user.id))) {
    return jsonWithCors(req, { error: "Forbidden" }, { status: 403 });
  }

  const { key } = await params;
  const existing = await prisma.space.findUnique({ where: { key } });
  if (!existing) {
    return jsonWithCors(req, { error: "Space not found." }, { status: 404 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const data: {
    name?: string;
    description?: string | null;
    icon?: string;
    tone?: string;
    sortOrder?: number;
    archived?: boolean;
  } = {};

  if (typeof body.name === "string") {
    const name = body.name.trim().slice(0, 60);
    if (!name) {
      return jsonWithCors(req, { error: "Name can't be empty." }, { status: 400 });
    }
    data.name = name;
  }
  if (typeof body.description === "string") {
    data.description = body.description.trim().slice(0, 200) || null;
  }
  if (typeof body.icon === "string" && body.icon.trim()) {
    data.icon = body.icon.trim().slice(0, 60);
  }
  if (
    typeof body.tone === "string" &&
    (SPACE_TONES as readonly string[]).includes(body.tone)
  ) {
    data.tone = body.tone;
  }
  if (typeof body.sortOrder === "number" && Number.isFinite(body.sortOrder)) {
    data.sortOrder = Math.round(body.sortOrder);
  }
  if (typeof body.archived === "boolean") {
    data.archived = body.archived;
  }

  const space = await prisma.space.update({ where: { key }, data });
  return jsonWithCors(req, { space });
}
