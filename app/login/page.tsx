import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

// Google sign-in availability is read from the runtime environment, not baked at build time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your Venaxa account to continue your courses, check your wallet and follow your network.",
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<{ next?: string | string[]; error?: string | string[] }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next, error } = await searchParams;
  const reason = Array.isArray(error) ? error[0] : error;
  const rawNext = Array.isArray(next) ? next[0] : next;
  const nextPath = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : undefined;
  const googleEnabled = Boolean(
    (process.env.GOOGLE_CLIENT_ID ?? process.env.AUTH_GOOGLE_ID) &&
      (process.env.GOOGLE_CLIENT_SECRET ?? process.env.AUTH_GOOGLE_SECRET),
  );

  return (
    <AuthShell
      title="Welcome back"
      description="Log in to pick up where you left off."
      footer={
        <>
          New to Venaxa?{" "}
          <Link href="/register" className="font-medium text-primary underline-offset-4 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {reason === "suspended" ? (
        <p
          role="alert"
          className="mb-5 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          This account is suspended. Contact support@venaxa.xyz if you think that&apos;s a mistake.
        </p>
      ) : null}
      <LoginForm googleEnabled={googleEnabled} next={nextPath} />
    </AuthShell>
  );
}
