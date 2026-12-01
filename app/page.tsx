import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  BookOpen,
  Check,
  CheckSquare,
  Globe2,
  GraduationCap,
  Network,
  ShieldCheck,
  UserPlus,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { formatAmount } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { GatewayMark, type GatewayId } from "@/components/payments/GatewayMark";
import { DemoDialog } from "@/components/landing/DemoDialog";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { MagicCard } from "@/components/landing/MagicCard";
import { Reveal } from "@/components/landing/Reveal";
import { Spotlight } from "@/components/landing/Spotlight";
import { TextGenerate } from "@/components/landing/TextGenerate";
import { getPublicSettings, type PublicSettings } from "@/lib/settings";
import { prisma } from "@/lib/prisma";
import { buildFaqs } from "@/lib/mock/landing";
import { SITE } from "@/lib/site";

/* --------------------------------- SEO ---------------------------------- */

// Renders per request: the copy quotes live payout settings, and the build stage has no
// database to read them from. One indexed row per visit is cheap.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  description: SITE.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: SITE.title, description: SITE.description },
  robots: { index: true, follow: true },
};

const buildJsonLd = (faqs: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE.url}/#organization`,
      name: SITE.name,
      url: SITE.url,
      logo: `${SITE.url}/icon.svg`,
      email: SITE.email,
      areaServed: SITE.countries.map((name) => ({ "@type": "Country", name })),
    },
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      url: SITE.url,
      name: SITE.name,
      publisher: { "@id": `${SITE.url}/#organization` },
    },
    {
      "@type": "Product",
      name: "Venaxa Premium Membership",
      description: "Full course library, task marketplace, affiliate dashboard and 5-level network tree.",
      brand: { "@id": `${SITE.url}/#organization` },
      offers: {
        "@type": "Offer",
        price: SITE.membership.pkr,
        priceCurrency: "PKR",
        url: `${SITE.url}/register`,
        availability: "https://schema.org/InStock",
      },
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
});

/* -------------------------------- Content -------------------------------- */

const PAY_WITH: GatewayId[] = ["jazzcash", "easypaisa", "upi", "binance"];

const buildSteps = (s: PublicSettings): { icon: LucideIcon; title: string; body: string }[] => [
  {
    icon: UserPlus,
    title: "Join",
    body: `Create your account, pay PKR ${formatAmount(SITE.membership.pkr)} with JazzCash, EasyPaisa, UPI or Binance Pay, and upload your receipt.`,
  },
  {
    icon: GraduationCap,
    title: "Learn & Earn",
    body: "Take any course in the library, complete paid micro-tasks, and invite friends to grow your binary network.",
  },
  {
    icon: Banknote,
    title: "Withdraw",
    body: `Bonuses land in your wallet. From PKR ${formatAmount(s.minWithdrawal)}, cash out to your mobile wallet, UPI or crypto.`,
  },
];

// Three wide + three narrow cards fill a 3-column grid exactly: (wide, narrow) (narrow, wide) (wide, narrow).
const buildFeatures = (s: PublicSettings): { icon: LucideIcon; title: string; body: string; tag: string; wide?: boolean }[] => [
  {
    icon: BookOpen,
    title: "Courses",
    body: "Excel, freelancing, spoken English, web development, design and more, in short lessons you can finish on your phone.",
    tag: "Course library",
    wide: true,
  },
  { icon: CheckSquare, title: "Tasks", body: "Follow, review, survey and write. Upload proof and get paid once it's approved.", tag: "From PKR 30" },
  { icon: ShieldCheck, title: "2FA Security", body: "Link your phone and protect logins and withdrawals with Google Authenticator.", tag: "TOTP" },
  {
    icon: Network,
    title: "Affiliate",
    body: `Earn on five levels, from PKR ${formatAmount(s.l1)} for a direct referral down to PKR ${formatAmount(s.l5)} at level 5, plus a PKR ${formatAmount(s.pairBonus)} pair bonus whenever both legs of your binary tree are active.`,
    tag: "5 levels",
    wide: true,
  },
  {
    icon: Globe2,
    title: "Global Payments",
    body: "Local wallets in Pakistan, UPI and Google Pay in India, and Binance Pay, USDT or Bitcoin anywhere else.",
    tag: "9 methods",
    wide: true,
  },
  { icon: Zap, title: "Fast Withdrawals", body: "Request a payout in a few taps and follow its status in your wallet until it's paid.", tag: `Min PKR ${formatAmount(s.minWithdrawal)}` },
];

const INCLUDED = [
  "Full course library",
  "Task marketplace access",
  "Affiliate dashboard and 5-level payouts",
  "Binary network tree with pair bonuses",
  "Wallet with local and crypto withdrawals",
  "Two-factor authentication",
];

/* --------------------------------- Page ---------------------------------- */

export default async function LandingPage() {
  const [settings, courseCount] = await Promise.all([
    getPublicSettings(),
    prisma.course.count({ where: { isPublished: true } }),
  ]);
  const faqs = buildFaqs(settings);
  const steps = buildSteps(settings);
  const features = buildFeatures(settings);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd(faqs)).replace(/</g, "\\u003c") }}
      />
      <LandingHeader />

      <main id="main">
        {/* Hero */}
        <section className="relative flex min-h-dvh items-center overflow-hidden pt-16">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,black_30%,transparent_80%)]"
          />
          <Spotlight className="-top-40 left-0 md:-top-24 md:left-56" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-background" />

          <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center px-4 py-20 text-center sm:px-6">
            <Link
              href="#pricing"
              className="group mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] py-1 pl-1 pr-3 tap-target text-xs text-muted-foreground backdrop-blur transition-colors hover:border-primary/40 hover:text-foreground"
            >
              <span className="rounded-full bg-primary px-2 py-1 font-semibold text-primary-foreground">Premium</span>
              One membership · PKR {formatAmount(SITE.membership.pkr)}
              <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <h1 className="max-w-4xl text-5xl font-semibold leading-[1.05] tracking-[-0.035em] text-foreground lg:text-6xl">
              <TextGenerate lines={["Build Your Network.", "Earn Your Future."]} highlight={["Future."]} />
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-xl">
              Learn practical skills from our course library, get paid for micro-tasks, and earn on five levels of
              referrals, all from one membership.
            </p>

            <div className="mt-10 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button asChild size="lg" className="shadow-glow">
                <Link href="/register">
                  Get Started
                  <ArrowRight />
                </Link>
              </Button>
              <DemoDialog />
            </div>

            <div className="mt-12 flex flex-col items-center gap-3">
              <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Pay with</p>
              <ul className="flex items-center gap-5">
                {PAY_WITH.map((id) => (
                  <li key={id}>
                    <GatewayMark id={id} size={24} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Social proof */}
        <section aria-label="Venaxa in numbers" className="border-y border-border bg-card/30">
          <dl className="mx-auto grid max-w-6xl grid-cols-3 divide-x divide-border px-4 sm:px-6">
            {[
              { value: String(courseCount), label: "Courses" },
              { value: String(SITE.countries.length), label: "Countries" },
              { value: formatAmount(SITE.membership.pkr), label: "PKR membership" },
            ].map((s) => (
              <div key={s.label} className="flex flex-col items-center gap-1 py-8 text-center">
                <dt className="order-2 text-xs uppercase tracking-[0.14em] text-muted-foreground sm:text-sm">{s.label}</dt>
                <dd className="order-1 text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-32">
          <Reveal className="mx-auto mb-14 max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-3xl">Three steps from sign-up to payout</h2>
          </Reveal>
          <div className="relative">
          <div aria-hidden className="pointer-events-none absolute left-[16%] right-[16%] top-11 hidden h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent md:block" />
          <ol className="relative grid gap-5 md:grid-cols-3">
            {steps.map((step, i) => (
              <Reveal key={step.title} as="li" delay={i * 0.1} className="relative rounded-xl border border-border bg-card/40 p-6">
                <div className="mb-5 flex items-center gap-3">
                  <span className="relative grid size-11 place-items-center rounded-xl border border-primary/30 bg-background text-primary">
                    <step.icon aria-hidden className="size-5" />
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-muted-foreground">Step {i + 1}</span>
                </div>
                <h3 className="text-xl font-semibold text-foreground">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </Reveal>
            ))}
          </ol>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6 lg:pb-32">
          <Reveal className="mx-auto mb-14 max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-3xl">Everything in one membership</h2>
            <p className="mt-4 text-muted-foreground">Learn, earn and grow your team from a single dashboard.</p>
          </Reveal>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <Reveal key={f.title} as="li" delay={(i % 3) * 0.08} className={f.wide ? "lg:col-span-2" : undefined}>
                <MagicCard>
                  <div className="flex h-full flex-col gap-4 p-6">
                    <div className="flex items-center justify-between">
                      <span className="grid size-11 place-items-center rounded-xl border border-border bg-background text-primary">
                        <f.icon aria-hidden className="size-5" />
                      </span>
                      <span className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">{f.tag}</span>
                    </div>
                    <h3 className="text-xl font-semibold text-foreground">{f.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                  </div>
                </MagicCard>
              </Reveal>
            ))}
          </ul>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6 lg:pb-32">
          <Reveal className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-3xl">One plan. Everything included.</h2>
          </Reveal>
          <Reveal className="mx-auto max-w-lg">
            <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-[radial-gradient(100%_80%_at_50%_0%,rgba(198,244,50,0.14),transparent_60%),#111113] p-8 shadow-glow sm:p-10">
              <div aria-hidden className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent" />
              <h3 className="text-base font-semibold text-foreground">Premium Membership</h3>
              <p className="mt-5 flex items-baseline gap-2">
                <span className="text-5xl font-semibold tracking-tight tabular-nums text-foreground sm:text-6xl">
                  {formatAmount(SITE.membership.pkr)}
                </span>
                <span className="text-xl font-medium text-muted-foreground">PKR</span>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                ₹{SITE.membership.inr} in India · US${SITE.membership.usd} everywhere else
              </p>
              <ul className="mt-8 flex flex-col gap-3">
                {INCLUDED.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-foreground/90">
                    <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                      <Check aria-hidden className="size-3" strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <Button asChild size="lg" className="mt-9 w-full">
                <Link href="/register">
                  Join Now
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </Reveal>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl px-4 pb-24 sm:px-6 lg:pb-32">
          <Reveal className="mb-10 text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-3xl">Questions, answered</h2>
          </Reveal>
          <Reveal>
            <Accordion type="single" collapsible className="border-t border-border">
              {faqs.map((f, i) => (
                <AccordionItem key={f.q} value={`q${i}`}>
                  <AccordionTrigger>{f.q}</AccordionTrigger>
                  <AccordionContent>{f.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
        </section>

        {/* CTA banner */}
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <Reveal>
            {/* FIX: on lime, the lime focus outline is invisible, so this block switches --ring to ink. */}
            <div className="relative overflow-hidden rounded-2xl bg-primary px-6 py-14 text-center text-primary-foreground [--ring:var(--primary-foreground)] sm:px-12 sm:py-16">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#0b0b0c12_1px,transparent_1px),linear-gradient(to_bottom,#0b0b0c12_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]"
              />
              <h2 className="relative text-3xl font-semibold tracking-tight sm:text-5xl">Start Earning Today</h2>
              <p className="relative mx-auto mt-4 max-w-md text-base text-primary-foreground/75">
                Create your account in a minute and activate it with JazzCash, EasyPaisa, UPI or Binance Pay.
              </p>
              <Button
                asChild
                size="lg"
                className="relative mt-8 bg-primary-foreground text-primary hover:bg-primary-foreground/90"
              >
                <Link href="/register">
                  Create your account
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </Reveal>
        </section>
      </main>

      <LandingFooter />
    </>
  );
}
