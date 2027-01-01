import Link from "next/link";
import Logo from "./Logo";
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
      <PageContainer className="space-y-5 py-8">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <Logo size="sm" />
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-1">
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="text-sm text-muted transition-colors hover:text-ink"
              >
                {label}
              </Link>
            ))}
            <AdConsentSettingsButton />
          </nav>
        </div>
        <p className="text-sm text-muted">
          Subh Tools is not affiliated with any government body. Always confirm
          sizes in your exam notification.
        </p>
      </PageContainer>
    </footer>
  );
}
