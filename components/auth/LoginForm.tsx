"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { signIn, getSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { GoogleButton, OrDivider } from "@/components/auth/GoogleButton";

const schema = z.object({
  email: z.string().trim().min(1, "Enter your email.").pipe(z.email("Enter a valid email address.")),
  password: z.string().min(1, "Enter your password."),
});

type Values = z.infer<typeof schema>;

export function LoginForm({ googleEnabled = false, next }: { googleEnabled?: boolean; next?: string }) {
  const router = useRouter();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" }, mode: "onTouched" });

  // 2FA step: credentials are held only until the code is checked.
  const [stage, setStage] = React.useState<"credentials" | "code">("credentials");
  const [pending, setPending] = React.useState<Values | null>(null);
  const [code, setCode] = React.useState("");
  const [codeError, setCodeError] = React.useState<string | null>(null);
  const [checking, setChecking] = React.useState(false);

  const finishSignIn = async (values: Values, oneTimeCode?: string) => {
    const result = await signIn("credentials", {
      email: values.email.trim().toLowerCase(),
      password: values.password,
      ...(oneTimeCode ? { code: oneTimeCode.trim() } : {}),
      redirect: false,
    });

    // NextAuth can resolve with ok: true and an `error` set, so verify the session exists.
    const session = result?.ok && !result.error ? await getSession() : null;
    if (!session?.user) return null;

    toast.success("Welcome back");
    router.push(next && next.startsWith("/") ? next : session.user.isAdmin ? "/admin" : "/dashboard");
    router.refresh();
    return session;
  };

  const onSubmit = async (values: Values) => {
    setChecking(true);
    try {
      const pre = await fetch("/api/auth/precheck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: values.email.trim().toLowerCase(), password: values.password }),
      })
        .then((r) => r.json())
        .catch(() => ({ requires2fa: false }));

      if (pre?.requires2fa) {
        setPending(values);
        setStage("code");
        setCode("");
        setCodeError(null);
        return;
      }

      const session = await finishSignIn(values);
      if (!session) {
        const message = "That email and password don't match an account. Check both and try again.";
        toast.error("Couldn't sign you in", { description: message });
        form.setError("root.server", { message });
      }
    } finally {
      setChecking(false);
    }
  };

  const onVerify = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!pending) return;
    if (code.trim().length < 6) {
      setCodeError("Enter the 6-digit code, or one of your recovery codes.");
      return;
    }

    setChecking(true);
    setCodeError(null);
    try {
      const session = await finishSignIn(pending, code);
      if (!session) {
        setCodeError("That code isn't valid. Use the current code from your authenticator, or a recovery code.");
      }
    } finally {
      setChecking(false);
    }
  };

  if (stage === "code") {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex items-start gap-3 rounded-lg border border-border bg-card/60 p-4">
          <KeyRound aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="text-sm">
            <p className="font-medium text-foreground">Two-factor authentication</p>
            <p className="mt-1 text-muted-foreground">
              Open your authenticator app and enter the 6-digit code for this account. A recovery code works too.
            </p>
          </div>
        </div>

        <form onSubmit={onVerify} noValidate className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-code" className="text-sm font-medium text-foreground">
              Authentication code
            </label>
            <Input
              id="login-code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (codeError) setCodeError(null);
              }}
              inputMode="text"
              autoComplete="one-time-code"
              autoFocus
              placeholder="123 456"
              aria-invalid={Boolean(codeError) || undefined}
              aria-describedby={codeError ? "login-code-error" : undefined}
              className="font-mono text-base tracking-[0.3em]"
            />
            {codeError && (
              <p id="login-code-error" role="alert" className="text-xs text-danger">
                {codeError}
              </p>
            )}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={checking}>
            {checking ? (
              <>
                <Loader2 className="animate-spin" />
                Checking…
              </>
            ) : (
              "Verify and sign in"
            )}
          </Button>

          <button
            type="button"
            onClick={() => {
              setStage("credentials");
              setPending(null);
              setCode("");
              setCodeError(null);
            }}
            className="tap-target inline-flex items-center justify-center gap-2 rounded text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Use a different account
          </button>
        </form>
      </div>
    );
  }

  return (
    <>
      {googleEnabled ? (
        <>
          <GoogleButton callbackUrl={next && next.startsWith("/") ? next : "/dashboard"} />
          <OrDivider />
        </>
      ) : null}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="current-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormAlert message={form.formState.errors.root?.server?.message} />
          <Button type="submit" size="lg" className="mt-1 w-full" disabled={form.formState.isSubmitting || checking}>
            {form.formState.isSubmitting || checking ? (
              <>
                <Loader2 className="animate-spin" />
                Logging in…
              </>
            ) : (
              "Login"
            )}
          </Button>
        </form>
      </Form>
    </>
  );
}
