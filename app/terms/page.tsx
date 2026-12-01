import type { Metadata } from "next";

import { LegalArticle } from "@/components/legal/LegalArticle";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using Venaxa: membership, acceptable use, payouts and termination.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <LegalArticle slug="terms" />;
}
