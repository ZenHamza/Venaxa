import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";

import { Toaster } from "@/components/ui/sonner";
import { AuthSessionProvider } from "@/components/providers/session-provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://venaxa.xyz"),
  applicationName: "Venaxa",
  title: {
    default: "Venaxa — Learn, earn and grow your network",
    template: "%s | Venaxa",
  },
  description:
    "Venaxa is a premium EdTech platform: a full course library, a micro-task marketplace and a 5-level affiliate network in one membership.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Venaxa",
    locale: "en_US",
    url: "https://venaxa.xyz",
    title: "Venaxa — Learn, earn and grow your network",
    description:
      "A full course library, a micro-task marketplace and a 5-level affiliate network in one membership.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Venaxa — Learn, earn and grow your network",
    description:
      "A full course library, a micro-task marketplace and a 5-level affiliate network in one membership.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0B0B0C",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`dark ${inter.variable}`} suppressHydrationWarning>
      <head>
        {/* Google Tag Manager container GTM-WPRBGMPC */}
        <Script id="gtm-init" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-WPRBGMPC');`}
        </Script>
      </head>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-WPRBGMPC"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager"
          />
        </noscript>
        <a
          href="#main"
          className="sr-only rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100]"
        >
          Skip to content
        </a>
        <AuthSessionProvider>{children}</AuthSessionProvider>
        <Toaster />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "Venaxa",
              url: "https://venaxa.xyz",
              logo: "https://venaxa.xyz/icon.svg",
              description:
                "Premium EdTech platform with a course library, a micro-task marketplace and a 5-level affiliate network.",
              email: "support@venaxa.xyz",
              areaServed: ["PK", "IN", "BD", "US", "CA"],
            }),
          }}
        />
      </body>
    </html>
  );
}
