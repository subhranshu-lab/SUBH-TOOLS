import type { Metadata } from "next";
import AdConsentProvider from "@/components/ads/AdConsentProvider";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import { getSiteUrl } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Subh Tools",
    template: "%s | Subh Tools",
  },
  description: "Free tools for Indian exam and job application forms.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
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
