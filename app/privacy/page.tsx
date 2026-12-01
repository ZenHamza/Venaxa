import type { Metadata } from "next";

import { LegalArticle } from "@/components/legal/LegalArticle";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What Venaxa collects, why it collects it, and how members can access or delete their data.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <LegalArticle slug="privacy" />;
}
