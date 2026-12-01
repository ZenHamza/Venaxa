"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Gift, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { GoogleButton, OrDivider } from "@/components/auth/GoogleButton";

const schema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name."),
    email: z.string().trim().min(1, "Enter your email.").pipe(z.email("Enter a valid email address.")),
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/\d/, "Include at least one number."),
    confirmPassword: z.string().min(1, "Confirm your password."),
    referralCode: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => v === "" || /^[A-Z0-9]{4,16}$/.test(v), "Codes are 4–16 letters or numbers."),
  })
  .refine((v) => v.password === v.confirmPassword, { message: "Passwords don't match.", path: ["confirmPassword"] });

type Values = z.input<typeof schema>;

function strength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(4, score);
}
const STRENGTH_LABEL = ["Too short", "Weak", "Fair", "Good", "Strong"];

export function RegisterForm({ initialRef, googleEnabled = false, next }: { initialRef: string; googleEnabled?: boolean; next?: string }) {
  const router = useRouter();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: "", email: "", password: "", confirmPassword: "", referralCode: initialRef },
    mode: "onTouched",
  });
  const password = form.watch("password");
  const level = password ? strength(password) : 0;
  const refFromLink = Boolean(initialRef);

  const onSubmit = async (values: Values) => {
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        referralCode: values.referralCode || undefined,
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as { error?: string };

    if (!response.ok) {
      toast.error("Couldn't create your account", { description: payload.error ?? "Please try again." });
      // FIX: keep the error on the form, not only in a disappearing toast.
      form.setError("root.server", { message: payload.error ?? "We couldn't create your account. Please try again." });
      return;
    }

    await signIn("credentials", {
      email: values.email.trim().toLowerCase(),
      password: values.password,
      redirect: false,
    });

    toast.success("Account created", { description: "One more step: activate your membership." });
    router.push(next && next.startsWith("/") ? next : "/deposit");
    router.refresh();
  };

  return (
    <>
      {googleEnabled ? (
        <>
          <GoogleButton label="Sign up with Google" callbackUrl={next && next.startsWith("/") ? next : "/deposit"} />
          <OrDivider />
        </>
      ) : null}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full name</FormLabel>
                <FormControl>
                  <Input autoComplete="name" placeholder="Ayesha Khan" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
                  <PasswordInput autoComplete="new-password" {...field} />
                </FormControl>
                {password && !form.formState.errors.password ? (
                  <div className="flex items-center gap-2" aria-live="polite">
                    <div className="flex flex-1 gap-1" aria-hidden>
                      {[0, 1, 2, 3].map((i) => (
                        <span
                          key={i}
                          className={cn(
                            "h-1 flex-1 rounded-full transition-colors",
                            i < level ? (level >= 3 ? "bg-primary" : level === 2 ? "bg-amber-400" : "bg-destructive") : "bg-border",
                          )}
                        />
                      ))}
                    </div>
                    <span className="w-16 text-right text-xs text-muted-foreground">{STRENGTH_LABEL[level]}</span>
                  </div>
                ) : (
                  <FormDescription>At least 8 characters, with a letter and a number.</FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Confirm password</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="referralCode"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Referral code <span className="font-normal text-muted-foreground">(optional)</span>
                </FormLabel>
                <div className="relative">
                  <Gift
                    aria-hidden
                    className={cn("pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2", refFromLink ? "text-primary" : "text-muted-foreground")}
                  />
                  <FormControl>
                    <Input
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="e.g. AYK2041"
                      {...field}
                      onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                      className={cn("pl-10 font-mono uppercase", refFromLink && "border-primary/40")}
                    />
                  </FormControl>
                </div>
                {refFromLink && <FormDescription>Applied from your invite link. Your sponsor gets credit when you activate.</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormAlert message={form.formState.errors.root?.server?.message} />
          <Button type="submit" size="lg" className="mt-1 w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? (
              <>
                <Loader2 className="animate-spin" />
                Creating account…
              </>
            ) : (
              "Create Account"
            )}
          </Button>

          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            By creating an account you agree to the{" "}
            <Link href="/terms" className="text-foreground underline-offset-4 hover:underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-foreground underline-offset-4 hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </form>
      </Form>
    </>
  );
}
