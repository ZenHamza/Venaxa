import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

// Google sign-in availability is read from the runtime environment, not baked at build time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create your account",
  description:
    "Sign up for Venaxa in a minute. Add your referral code, then activate Premium to unlock courses, paid tasks and affiliate earnings.",
  alternates: { canonical: "/register" },
};

type Props = { searchParams: Promise<{ ref?: string | string[]; next?: string | string[] }> };

export default async function RegisterPage({ searchParams }: Props) {
  const googleEnabled = Boolean(
    (process.env.GOOGLE_CLIENT_ID ?? process.env.AUTH_GOOGLE_ID) &&
      (process.env.GOOGLE_CLIENT_SECRET ?? process.env.AUTH_GOOGLE_SECRET),
  );

  const { ref, next } = await searchParams;
  const rawNext = Array.isArray(next) ? next[0] : next;
  // Only internal paths, never an absolute URL.
  const nextPath = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : undefined;
  const raw = Array.isArray(ref) ? ref[0] : ref;
  // Only accept something that looks like a code; anything else is ignored rather than echoed.
  const initialRef = raw && /^[A-Za-z0-9]{4,16}$/.test(raw) ? raw.toUpperCase() : "";

  return (
    <AuthShell
      title="Create your account"
      description="Join Venaxa, then activate Premium to start learning and earning."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Login
          </Link>
        </>
      }
    >
      <RegisterForm initialRef={initialRef} googleEnabled={googleEnabled} next={nextPath} />
    </AuthShell>
  );
}
