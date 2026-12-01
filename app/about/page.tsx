import type { Metadata } from "next";

import { LegalArticle } from "@/components/legal/LegalArticle";

export const metadata: Metadata = {
  title: "About",
  description: "Why we built Venaxa around practical skills, honest tasks and transparent payouts.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return <LegalArticle slug="about" />;
}
