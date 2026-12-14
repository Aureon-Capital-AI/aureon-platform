import { requireActiveMember } from "@/lib/guard";
import { prisma } from "@/lib/db";
import { jsonWithCors, preflight } from "@/lib/cors";
import { findActiveSpace } from "@/lib/spaces";

export function OPTIONS(req: Request) {
  return preflight(req);
}

type Ctx = { params: Promise<{ key: string }> };

/** Join a space. Idempotent. */
export async function POST(req: Request, { params }: Ctx) {
  const member = await requireActiveMember(req);
  if (member instanceof Response) return member;
  const userId = member.id;

  const { key } = await params;
  const space = await findActiveSpace(key);
  if (!space) {
    return jsonWithCors(req, { error: "Space not found." }, { status: 404 });
  }

  await prisma.spaceMember.upsert({
    where: { spaceId_userId: { spaceId: space.id, userId } },
    update: {},
    create: { spaceId: space.id, userId },
  });
  const memberCount = await prisma.spaceMember.count({
    where: { spaceId: space.id },
  });
  return jsonWithCors(req, { joined: true, memberCount });
}

/** Leave a space. Idempotent. */
export async function DELETE(req: Request, { params }: Ctx) {
  const member = await requireActiveMember(req);
  if (member instanceof Response) return member;
  const userId = member.id;

  const { key } = await params;
  const space = await prisma.space.findUnique({ where: { key } });
  if (!space) {
    return jsonWithCors(req, { error: "Space not found." }, { status: 404 });
  }

  await prisma.spaceMember.deleteMany({
    where: { spaceId: space.id, userId },
  });
  const memberCount = await prisma.spaceMember.count({
    where: { spaceId: space.id },
  });
  return jsonWithCors(req, { joined: false, memberCount });
}
