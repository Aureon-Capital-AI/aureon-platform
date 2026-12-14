import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { listSpaces } from "@/lib/spaces";
import { suggestHandle } from "@/lib/handles";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { SessionRefresh } from "@/components/onboarding/session-refresh";
import { Logo } from "@/components/layout/logo";

export default async function WelcomePage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true, handle: true, onboardedAt: true },
  });
  if (!user) redirect("/login");

  // Already onboarded (e.g. on another device): refresh the stale session
  // token so the proxy stops sending them here, then go home.
  if (user.onboardedAt) {
    return <SessionRefresh to="/" />;
  }

  const [spaces, handle] = await Promise.all([
    listSpaces(userId),
    user.handle ? Promise.resolve(user.handle) : suggestHandle(user.name || user.email),
  ]);
  const firstName = user.name?.trim().split(/\s+/)[0] ?? null;

  return (
    <div className="min-h-dvh w-full bg-background px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <h1 className="text-center text-2xl font-bold text-foreground">
          Welcome{firstName ? `, ${firstName}` : ""}
        </h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">
          Three quick steps and you&apos;re in the Aureon community.
        </p>
        <OnboardingForm initialHandle={handle} spaces={spaces} />
      </div>
    </div>
  );
}
