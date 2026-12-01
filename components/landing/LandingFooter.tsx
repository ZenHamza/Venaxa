import Link from "next/link";
import { Mail } from "lucide-react";

import { Logo } from "@/components/brand/Logo";
import { SITE } from "@/lib/site";

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Platform",
    links: [
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#features", label: "Features" },
      { href: "/#pricing", label: "Pricing" },
      { href: "/blog", label: "Blog" },
      { href: "/about", label: "About" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms of Service" },
      { href: "/refund", label: "Refund Policy" },
      { href: "/dmca", label: "DMCA" },
    ],
  },
];

// FIX: footer links grow to 44px rows on touch screens.
const linkClass =
  "rounded text-sm text-muted-foreground transition-colors hover:text-foreground pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:items-center";

export function LandingFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="flex flex-col gap-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Skill courses, paid micro-tasks and a 5-level affiliate network in one membership. Serving{" "}
            {SITE.countries.slice(0, -1).join(", ")} and {SITE.countries.at(-1)}.
          </p>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="mb-4 text-sm font-semibold text-foreground">{col.title}</h2>
            <ul className="flex flex-col gap-3 pointer-coarse:gap-0">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkClass}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <h2 className="mb-4 text-sm font-semibold text-foreground">Contact</h2>
          <ul className="flex flex-col gap-3 pointer-coarse:gap-0">
            <li>
              <a href={`mailto:${SITE.email}`} className={`${linkClass} inline-flex items-center gap-2`}>
                <Mail aria-hidden className="size-4" />
                {SITE.email}
              </a>
            </li>
            <li>
              <Link href="/contact" className={linkClass}>
                Contact form
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Venaxa. All rights reserved.</p>
          <p className="max-w-xl sm:text-right">
            Earnings depend on your own activity and referrals and are not guaranteed. Brand names belong to their owners.
          </p>
        </div>
      </div>
    </footer>
  );
}
