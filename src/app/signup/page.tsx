import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";
import { GoogleButton } from "@/components/auth/google-button";
import { googleEnabled } from "@/auth";

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="Join Aureon Capital AI."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {googleEnabled() ? (
        <Suspense fallback={<div className="h-20" />}>
          <GoogleButton label="Sign up with Google" />
        </Suspense>
      ) : null}
      <SignupForm />
    </AuthShell>
  );
}
