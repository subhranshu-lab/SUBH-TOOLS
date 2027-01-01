import type { Metadata } from "next";
import PageContainer from "@/components/layout/PageContainer";
import { generateCanonicalMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...generateCanonicalMetadata("/terms"),
  title: "Terms of Use",
  description: "Terms for using Subh Tools browser-based utilities.",
};

export default function TermsPage() {
  return (
    <PageContainer className="py-8">
      <main className="max-w-3xl space-y-6 text-ink">
        <header className="border-b border-line pb-6">
          <p className="text-[13px] font-medium text-muted">
            Subh Tools / Terms
          </p>
          <h1 className="mt-2 font-heading tracking-tight text-4xl font-medium">
            Terms of Use
          </h1>
          <p className="mt-2 text-sm text-muted">
            Last updated 30 December 2026.
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Using the tools
          </h2>
          <p>
            You may use Subh Tools to prepare your own images and PDFs and to
            calculate dates. You are responsible for checking the output,
            keeping an original copy, and following the application portal’s
            current instructions.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Example exam values
          </h2>
          <p>
            Exam-specific dimensions, file ranges, document lists, and age
            values marked EXAMPLE are placeholders. They are not official rules
            and may be incorrect for a particular notification or applicant.
            Verify the current official notification before uploading a file
            or deciding that you meet an age requirement.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Availability and output
          </h2>
          <p>
            The tools are provided as-is. Browser support, image quality, input
            file damage, and device memory can affect the result. No result is
            a guarantee that an application portal will accept a file or that
            an application is eligible.
          </p>
          <p>
            Do not rely on this site as your only copy of a document. Keep your
            original files and review every downloaded result before use.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            External services and links
          </h2>
          <p>
            Official exam sites and Google advertising are operated by third
            parties under their own terms and privacy policies. Subh Tools does
            not control those sites or their availability.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Changes and applicable rights
          </h2>
          <p>
            These terms may change when the site changes. Your use of the site
            remains subject to applicable law, including rights that cannot be
            excluded by these terms.
          </p>
        </section>
      </main>
    </PageContainer>
  );
}
