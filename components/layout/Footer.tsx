import Link from "next/link";
import PageContainer from "./PageContainer";
import { AdConsentSettingsButton } from "@/components/ads/AdConsentProvider";

const links = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms" },
  { href: "/disclaimer", label: "Disclaimer" },
];

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-line">
      <PageContainer className="space-y-4 py-6">
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              {label}
            </Link>
          ))}
          <AdConsentSettingsButton />
        </nav>
        <p className="text-sm text-muted">
          Subh Tools is not affiliated with any government body.
        </p>
      </PageContainer>
    </footer>
  );
}
