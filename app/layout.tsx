import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Hanken_Grotesk } from "next/font/google";
import AdConsentProvider from "@/components/ads/AdConsentProvider";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import { getSiteUrl } from "@/lib/seo";
import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const body = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Subh Tools",
    template: "%s | Subh Tools",
  },
  description: "Free tools for Indian exam and job application forms.",
  verification: {
    google: "GEJWVpV07e9ydXFpXFG5CzMpbEDLbQ1jWyzo2tAwNpw",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3ede2" },
    { media: "(prefers-color-scheme: dark)", color: "#1e1a16" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full ${display.variable} ${body.variable}`}>
      <body className="flex min-h-screen flex-col bg-background font-sans text-ink antialiased">
        <AdConsentProvider>
          <Header />
          <div className="flex-1">{children}</div>
          <Footer />
        </AdConsentProvider>
      </body>
    </html>
  );
}
