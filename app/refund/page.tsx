import type { Metadata } from "next";

import { LegalArticle } from "@/components/legal/LegalArticle";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "When a Venaxa membership can be refunded, how to request it, and what happens to bonuses.",
  alternates: { canonical: "/refund" },
};

export default function RefundPage() {
  return <LegalArticle slug="refund" />;
}
