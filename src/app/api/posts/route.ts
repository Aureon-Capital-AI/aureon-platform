import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { jsonWithCors, preflight } from "@/lib/cors";
import { publicName } from "@/lib/user-display";
import { findActiveSpace } from "@/lib/spaces";
import { rateLimited, requireActiveMember, isActiveAdmin } from "@/lib/guard";

export function OPTIONS(req: Request) {
  return preflight(req);
}

export async function GET(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return jsonWithCors(req, { error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const community = searchParams.get("community");
  // ?sort=trending: the past week's posts ranked by votes, then comments.
  const trending = searchParams.get("sort") === "trending";
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const posts = await prisma.post.findMany({
    where: {
      ...(community ? { communityKey: community } : {}),
      ...(trending ? { createdAt: { gte: weekAgo } } : {}),
    },
    orderBy: trending
      ? [
          { votes: { _count: "desc" } },
          { comments: { _count: "desc" } },
          { createdAt: "desc" },
        ]
      : { createdAt: "desc" },
    take: trending ? 5 : 50,
    include: {
      user: { select: { id: true, name: true, handle: true } },
      _count: { select: { votes: true, comments: true } },
      votes: { where: { userId }, select: { id: true } },
    },
  });

  const shaped = posts.map((p) => ({
    id: p.id,
    communityKey: p.communityKey,
    title: p.title,
    body: p.body,
    createdAt: p.createdAt,
    author: publicName(p.user),
    authorId: p.user.id,
    votes: p._count.votes,
    comments: p._count.comments,
    votedByMe: p.votes.length > 0,
    mine: p.user.id === userId,
  }));

  // Admins see moderation controls (delete any post/comment).
  return jsonWithCors(req, {
    posts: shaped,
    canModerate: await isActiveAdmin(session.user.id),
  });
}

export async function POST(req: Request) {
  const member = await requireActiveMember(req);
  if (member instanceof Response) return member;
  const userId = member.id;

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const communityKey =
    typeof body.communityKey === "string" ? body.communityKey.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const text = typeof body.body === "string" ? body.body.trim() : "";

  if (!communityKey || !title || !text) {
    return jsonWithCors(
      req,
      { error: "Community, title, and body are required." },
      { status: 400 }
    );
  }

  const space = await findActiveSpace(communityKey);
  if (!space) {
    return jsonWithCors(
      req,
      { error: "That space doesn't exist or is closed to new posts." },
      { status: 400 }
    );
  }

  const limited = await rateLimited(req, member, "post");
  if (limited) return limited;

  const created = await prisma.post.create({
    data: {
      userId,
      communityKey: space.key,
      title: title.slice(0, 160),
      body: text.slice(0, 4000),
    },
    include: {
      user: { select: { id: true, name: true, handle: true } },
    },
  });

  return jsonWithCors(
    req,
    {
      post: {
        id: created.id,
        communityKey: created.communityKey,
        title: created.title,
        body: created.body,
        createdAt: created.createdAt,
        author: publicName(created.user),
        authorId: created.user.id,
        votes: 0,
        comments: 0,
        votedByMe: false,
        mine: true,
      },
    },
    { status: 201 }
  );
}
