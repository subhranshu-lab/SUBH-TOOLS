import type { Metadata } from "next";
import ContactForm from "@/components/contact/ContactForm";
import PageContainer from "@/components/layout/PageContainer";
import { getContactEmail, isContactEmailConfigured } from "@/lib/contact";
import { generateCanonicalMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...generateCanonicalMetadata("/contact"),
  title: "Contact Subh Tools",
  description: "Contact the Subh Tools site owner about the website or its tools.",
};

export default function ContactPage() {
  const email = getContactEmail();
  return (
    <PageContainer className="py-8">
      <main className="max-w-3xl space-y-6 text-ink">
        <header className="border-b border-line pb-6">
          <p className="text-[13px] font-medium text-muted">
            Subh Tools / Contact
          </p>
          <h1 className="mt-2 font-heading tracking-tight text-4xl font-medium">Contact</h1>
          <p className="mt-2 text-muted">
            Send a correction, report a problem, or ask a question about the
            site.
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">Email</h2>
          <p>
            <a
              href={`mailto:${email}`}
              className="text-accent underline underline-offset-2"
            >
              {email}
            </a>
          </p>
          {!isContactEmailConfigured() && (
            <p className="text-sm text-warn">
              This is a placeholder address. Set NEXT_PUBLIC_CONTACT_EMAIL
              before publishing.
            </p>
          )}
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Contact form preview
          </h2>
          <ContactForm email={email} />
        </section>
      </main>
    </PageContainer>
  );
}
