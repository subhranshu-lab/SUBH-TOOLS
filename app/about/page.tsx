import type { Metadata } from "next";
import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";
import { generateCanonicalMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...generateCanonicalMetadata("/about"),
  title: "About Subh Tools",
  description:
    "Why Subh Tools exists and how it handles exam-form files in your browser.",
};

export default function AboutPage() {
  return (
    <PageContainer className="py-8">
      <main className="max-w-3xl space-y-6 text-ink">
        <header className="border-b border-line pb-6">
          <p className="text-[13px] font-medium text-muted">
            Subh Tools / About
          </p>
          <h1 className="mt-2 font-heading tracking-tight text-4xl font-medium">
            About Subh Tools
          </h1>
          <p className="mt-2 text-muted">
            Small browser tools for the files and details asked for on exam
            application forms.
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">Who runs it</h2>
          <p>
            Subh Tools is an independently maintained utility project. The
            individual operator is not currently named on this site. It is not
            run by an exam authority, government department, school, or
            coaching provider.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">Why it exists</h2>
          <p>
            Application forms often ask for a photo, signature, or document
            with a particular pixel size or file limit. Subh Tools brings
            common preparation steps together so applicants can check a file
            before uploading it to an application portal.
          </p>
          <p>
            Exam-specific values on this site are examples until checked
            against the current official notification. Always follow the
            instructions for the form you are submitting.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Privacy by design
          </h2>
          <p>
            Image and PDF tools process files in your browser. The site does
            not upload those files to a Subh Tools server. There are no user
            accounts and no individual analytics. Read the{" "}
            <Link
              href="/privacy-policy"
              className="text-accent underline underline-offset-2"
            >
              Privacy Policy
            </Link>{" "}
            for details about optional advertising and consent.
          </p>
        </section>
      </main>
    </PageContainer>
  );
}
