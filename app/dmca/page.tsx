import type { Metadata } from "next";

import { LegalArticle } from "@/components/legal/LegalArticle";

export const metadata: Metadata = {
  title: "DMCA Policy",
  description: "How to report infringing content on Venaxa and how counter-notices are handled.",
  alternates: { canonical: "/dmca" },
};

export default function DmcaPage() {
  return <LegalArticle slug="dmca" />;
}
