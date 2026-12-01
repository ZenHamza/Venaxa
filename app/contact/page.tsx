import type { Metadata } from "next";

import { LegalArticle } from "@/components/legal/LegalArticle";

export const metadata: Metadata = {
  title: "Contact",
  description: "How to reach the Venaxa team for account, payment and security questions.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return <LegalArticle slug="contact" />;
}
