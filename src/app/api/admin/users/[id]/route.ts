import { auth } from "@/auth";
import { isActiveAdmin } from "@/lib/guard";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { jsonWithCors, preflight } from "@/lib/cors";
import { temporaryPassword } from "@/lib/password-reset";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/**
 * Admin: change a user's role, suspend them, or issue a temporary password.
 * Body: { role?: "admin" | "member", suspended?: boolean, reason?: string,
 *         resetPassword?: true }
 * With resetPassword, the response includes `temporaryPassword` once; the
 * admin passes it to the member, who should change it in Settings.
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
  const body = (await req.json().catch(() => ({}))) as {
    role?: unknown;
    suspended?: unknown;
    reason?: unknown;
    resetPassword?: unknown;
  };

  const data: {
    role?: string;
    suspendedAt?: Date | null;
    suspendReason?: string | null;
    passwordHash?: string;
  } = {};

  let tempPassword: string | null = null;
  if (body.resetPassword === true) {
    tempPassword = temporaryPassword();
    data.passwordHash = await bcrypt.hash(tempPassword, 12);
  }

  if (body.role !== undefined) {
    const role = body.role === "admin" ? "admin" : "member";
    // Don't let an admin demote themselves (avoids locking out the last admin).
    if (id === session.user.id && role !== "admin") {
      return jsonWithCors(
        req,
        { error: "You can't change your own admin role." },
        { status: 400 }
      );
    }
    data.role = role;
  }

  if (typeof body.suspended === "boolean") {
    if (id === session.user.id) {
      return jsonWithCors(
        req,
        { error: "You can't suspend your own account." },
        { status: 400 }
      );
    }
    data.suspendedAt = body.suspended ? new Date() : null;
    data.suspendReason = body.suspended
      ? typeof body.reason === "string"
        ? body.reason.trim().slice(0, 200) || null
        : null
      : null;
  }

  const user = await prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      suspendedAt: true,
    },
  });
  return jsonWithCors(req, {
    user,
    ...(tempPassword ? { temporaryPassword: tempPassword } : {}),
  });
}
