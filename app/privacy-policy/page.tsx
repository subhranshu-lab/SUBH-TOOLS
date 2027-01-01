import type { Metadata } from "next";
import { AdConsentSettingsButton } from "@/components/ads/AdConsentProvider";
import PageContainer from "@/components/layout/PageContainer";
import { getContactEmail, isContactEmailConfigured } from "@/lib/contact";
import { generateCanonicalMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...generateCanonicalMetadata("/privacy-policy"),
  title: "Privacy Policy",
  description:
    "How Subh Tools handles browser-processed files, AdSense, cookies, and contact messages.",
};

export default function PrivacyPolicyPage() {
  const email = getContactEmail();
  return (
    <PageContainer className="py-8">
      <main className="max-w-3xl space-y-6 text-ink">
        <header className="border-b border-line pb-6">
          <p className="text-[13px] font-medium text-muted">
            Subh Tools / Privacy
          </p>
          <h1 className="mt-2 font-heading tracking-tight text-4xl font-medium">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-muted">
            Last updated 30 December 2026.
          </p>
        </header>

        <p>
          Subh Tools is an independent, browser-based utility site. This policy
          explains what happens to files, ad preferences, and messages when you
          use it. It is written with India’s Digital Personal Data Protection
          Act, 2023 (DPDP Act) in mind and is not legal advice.
        </p>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Files and calculator entries
          </h2>
          <p>
            Photo, signature, image-to-PDF, PDF, and passport-photo processing
            happens in your browser. The files are not uploaded to a Subh Tools
            server. File contents, dates of birth, and calculator results are
            not saved by this site after you leave the page.
          </p>
          <p>
            If a tool is unable to process a file, the file remains on your
            device. You can close the page to clear the tool’s in-memory
            working state.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Site requests and analytics
          </h2>
          <p>
            There are no accounts and no individual analytics on this site.
            Like other websites, the static hosting provider may process basic
            technical request information to deliver pages and protect its
            service. That does not include the local files used by the tools.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Ads, cookies, and your choice
          </h2>
          <p>
            When no AdSense client is configured, ad locations show
            placeholders and no advertising script is loaded. When configured,
            Google AdSense is loaded only after you choose “Accept ads”. If you
            reject, the script is not loaded and ad locations remain
            placeholders.
          </p>
          <p>
            After you accept, Google may store or read cookies and similar
            identifiers for advertising and related measurement, according to
            your settings and Google’s own policies. Google may process
            information such as browser or device identifiers and ad
            interactions. Subh Tools does not control Google’s processing.
          </p>
          <p>
            Your choice is saved in this browser’s local storage under
            “subh-tools-ad-consent”. This is a browser storage entry, not a
            cookie. Use the Ad choices control in the footer to change your
            choice. To opt out of personalized advertising with Google, visit{" "}
            <a
              href="https://adssettings.google.com/"
              target="_blank"
              rel="noreferrer"
              className="text-accent underline underline-offset-2"
            >
              Google Ads Settings
            </a>
            . You can also clear Google cookies using your browser settings.
            Rejecting later stops new ad units from being requested by this
            site; it cannot remove cookies Google has already placed.
          </p>
          <div className="flex items-center gap-3">
            <AdConsentSettingsButton />
            {!process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() && (
              <span className="text-sm text-muted">
                AdSense is not configured on this build.
              </span>
            )}
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Contact messages and the DPDP Act
          </h2>
          <p>
            The contact form is only a local interface. Submitting it does not
            send or save the information you typed. If you choose to email the
            site owner, your email provider and the recipient’s mail provider
            will handle that message. Avoid including passwords, identity
            documents, or other sensitive information.
          </p>
          <p>
            For a privacy query or a request about an email you sent, contact{" "}
            <a
              href={`mailto:${email}`}
              className="text-accent underline underline-offset-2"
            >
              {email}
            </a>
            . If the address is still a placeholder, it must be replaced before
            the site is published.
          </p>
          {!isContactEmailConfigured() && (
            <p className="text-sm text-warn">
              Set NEXT_PUBLIC_CONTACT_EMAIL to a monitored address before
              publishing this policy.
            </p>
          )}
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Changes to this policy
          </h2>
          <p>
            This page will be updated if the tools or advertising setup changes.
            Check the “Last updated” date when you return.
          </p>
        </section>
      </main>
    </PageContainer>
  );
}
