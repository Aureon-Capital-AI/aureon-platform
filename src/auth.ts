import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { authConfig } from "@/auth.config";

/** Google sign-in is offered only when its OAuth client is configured. */
export function googleEnabled(): boolean {
  return Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
}

const providers: Provider[] = [
  Credentials({
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    authorize: async (credentials) => {
      const email =
        typeof credentials?.email === "string"
          ? credentials.email.trim().toLowerCase()
          : null;
      const password =
        typeof credentials?.password === "string"
          ? credentials.password
          : null;
      if (!email || !password) return null;

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user?.passwordHash) return null;
      // Suspended members can't sign in.
      if (user.suspendedAt) return null;

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) return null;

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        role: user.role,
        onboarded: Boolean(user.onboardedAt),
      };
    },
  }),
];

if (googleEnabled()) {
  // Reads AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET from the environment.
  providers.push(Google);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers,
  callbacks: {
    ...authConfig.callbacks,

    /**
     * Google sign-in: only accept Google-verified emails, then find or create
     * the matching Aureon user and remember the Google account link. Linking by
     * email is safe here because Google has verified ownership of the address.
     */
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;

      const email =
        typeof profile?.email === "string"
          ? profile.email.trim().toLowerCase()
          : "";
      if (!email || profile?.email_verified !== true) return false;

      const existing = await prisma.user.findUnique({
        where: { email },
        select: { suspendedAt: true },
      });
      if (existing?.suspendedAt) return false;

      const user = await prisma.user.upsert({
        where: { email },
        update: {},
        create: {
          email,
          name: typeof profile.name === "string" ? profile.name : null,
          image: typeof profile.picture === "string" ? profile.picture : null,
          emailVerified: new Date(),
          role: "member",
        },
      });

      await prisma.account.upsert({
        where: {
          provider_providerAccountId: {
            provider: "google",
            providerAccountId: account.providerAccountId,
          },
        },
        update: {},
        create: {
          userId: user.id,
          type: account.type,
          provider: "google",
          providerAccountId: account.providerAccountId,
          id_token: account.id_token ?? null,
          scope: account.scope ?? null,
          token_type: account.token_type ?? null,
          expires_at: account.expires_at ?? null,
        },
      });

      return true;
    },

    /**
     * At sign-in, put the Aureon user's id and role on the token. Google's own
     * user id is not ours, so look the user up by email for Google sign-ins.
     */
    async jwt({ token, user, account, trigger }) {
      if (account?.provider === "google" && token.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: token.email.toLowerCase() },
          select: { id: true, role: true, onboardedAt: true },
        });
        if (dbUser) {
          token.id = dbUser.id;
          token.role = dbUser.role;
          token.onboarded = Boolean(dbUser.onboardedAt);
        }
        return token;
      }

      // The client calls `update()` after onboarding: refresh from the DB.
      if (trigger === "update" && typeof token.id === "string") {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id },
          select: { role: true, onboardedAt: true },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.onboarded = Boolean(dbUser.onboardedAt);
        }
        return token;
      }

      return authConfig.callbacks.jwt({ token, user });
    },
  },
});
