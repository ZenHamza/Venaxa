import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PagePlaceholder } from "@/components/dashboard/PagePlaceholder";
import { NAV_ITEMS } from "@/components/dashboard/nav-items";

/**
 * Temporary catch-all so every sidebar link resolves while the real pages are built.
 * A static route such as `dashboard/wallet/page.tsx` takes precedence over this file.
 */
const BUILT = new Set([
  "/dashboard",
  "/dashboard/network",
  "/dashboard/wallet",
  "/dashboard/tasks",
  "/dashboard/courses",
  "/dashboard/settings",
]);

const SECTIONS = NAV_ITEMS.filter((item) => !BUILT.has(item.href)).map((item) => ({
  slug: item.href.split("/").pop()!,
  label: item.label,
}));

type Props = { params: Promise<{ section: string }> };

export function generateStaticParams() {
  return SECTIONS.map(({ slug }) => ({ section: slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  return { title: SECTIONS.find((s) => s.slug === section)?.label };
}

export default async function SectionPage({ params }: Props) {
  const { section } = await params;
  const match = SECTIONS.find((s) => s.slug === section);
  if (!match) notFound();
  return <PagePlaceholder title={match.label} />;
}
