import { prisma } from "@/lib/db";

export { SPACE_TONES } from "@/lib/space-tones";

export type SpaceSummary = {
  key: string;
  name: string;
  description: string | null;
  icon: string;
  tone: string;
  sortOrder: number;
  archived: boolean;
  memberCount: number;
  postCount: number;
  joined: boolean;
};

/** Turn a display name into a url-safe key: "Prop Firms" -> "prop-firms". */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** An active (not archived) space by key, or null. */
export async function findActiveSpace(key: string) {
  const space = await prisma.space.findUnique({ where: { key } });
  return space && !space.archived ? space : null;
}

/**
 * Spaces with live member/post counts and whether `userId` has joined.
 * Archived spaces are included only when `includeArchived` is set (admins).
 */
export async function listSpaces(
  userId: string,
  { includeArchived = false }: { includeArchived?: boolean } = {}
): Promise<SpaceSummary[]> {
  const spaces = await prisma.space.findMany({
    where: includeArchived ? undefined : { archived: false },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { members: true } },
      members: { where: { userId }, select: { id: true } },
    },
  });

  const postCounts = await prisma.post.groupBy({
    by: ["communityKey"],
    _count: { _all: true },
  });
  const postsByKey = new Map(
    postCounts.map((p) => [p.communityKey, p._count._all])
  );

  return spaces.map((s) => ({
    key: s.key,
    name: s.name,
    description: s.description,
    icon: s.icon,
    tone: s.tone,
    sortOrder: s.sortOrder,
    archived: s.archived,
    memberCount: s._count.members,
    postCount: postsByKey.get(s.key) ?? 0,
    joined: s.members.length > 0,
  }));
}
