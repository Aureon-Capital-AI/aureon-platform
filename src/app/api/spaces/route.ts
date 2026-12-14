import { auth } from "@/auth";
import { isActiveAdmin } from "@/lib/guard";
import { prisma } from "@/lib/db";
import { jsonWithCors, preflight } from "@/lib/cors";
import { listSpaces, slugify, SPACE_TONES } from "@/lib/spaces";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** List spaces. Admins can pass ?all=1 to include archived ones. */
export async function GET(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return jsonWithCors(req, { error: "Unauthorized" }, { status: 401 });
  }

  const includeArchived =
    new URL(req.url).searchParams.get("all") === "1" &&
    (await isActiveAdmin(session.user.id));

  const spaces = await listSpaces(userId, { includeArchived });
  return jsonWithCors(req, { spaces });
}

/** Admin: create a space. */
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || !(await isActiveAdmin(session.user.id))) {
    return jsonWithCors(req, { error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
  if (!name) {
    return jsonWithCors(req, { error: "Name is required." }, { status: 400 });
  }

  const key = slugify(name);
  if (!key) {
    return jsonWithCors(
      req,
      { error: "Name must contain letters or numbers." },
      { status: 400 }
    );
  }
  if (await prisma.space.findUnique({ where: { key } })) {
    return jsonWithCors(
      req,
      { error: "A space with this name already exists." },
      { status: 409 }
    );
  }

  const description =
    typeof body.description === "string"
      ? body.description.trim().slice(0, 200) || null
      : null;
  const icon =
    typeof body.icon === "string" && body.icon.trim()
      ? body.icon.trim().slice(0, 60)
      : undefined;
  const tone =
    typeof body.tone === "string" &&
    (SPACE_TONES as readonly string[]).includes(body.tone)
      ? body.tone
      : undefined;

  const last = await prisma.space.findFirst({ orderBy: { sortOrder: "desc" } });

  const space = await prisma.space.create({
    data: {
      key,
      name,
      description,
      icon,
      tone,
      sortOrder: (last?.sortOrder ?? 0) + 10,
    },
  });

  return jsonWithCors(req, { space }, { status: 201 });
}
