import { prisma } from "@/lib/db";
import { sendMail } from "@/lib/mailer";
import { appUrl, createResetToken } from "@/lib/password-reset";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Request a password reset link. Always answers the same way so it can't be
 * used to discover which emails have accounts.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { email?: unknown };
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email)) {
    return Response.json(
      { error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true },
  });

  if (user) {
    const token = await createResetToken(user.id);
    if (token) {
      const link = `${appUrl()}/reset-password?token=${encodeURIComponent(token)}`;
      const hello = user.name?.trim().split(/\s+/)[0] ?? "there";
      try {
        await sendMail({
          to: email,
          subject: "Reset your Aureon password",
          text: `Hi ${hello},\n\nUse this link to set a new password for your Aureon Capital AI account. It works once and expires in 1 hour:\n\n${link}\n\nIf you didn't ask for this, you can ignore this email; your password won't change.\n\n— Aureon Capital AI`,
        });
      } catch (err) {
        // Don't reveal delivery problems to the requester; log for ops.
        console.error("[forgot-password] email failed", err);
      }
    }
  }

  return Response.json({ ok: true });
}
