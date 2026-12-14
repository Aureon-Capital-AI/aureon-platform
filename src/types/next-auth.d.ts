import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      onboarded: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role?: string;
    onboarded?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: string;
    /** false = must finish /welcome. Missing on tokens issued before onboarding existed. */
    onboarded?: boolean;
  }
}
