import type { Metadata } from "next";
import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";
import { generateCanonicalMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...generateCanonicalMetadata("/disclaimer"),
  title: "Disclaimer",
  description:
    "Subh Tools is independent and exam specifications must be checked against official notifications.",
};

export default function DisclaimerPage() {
  return (
    <PageContainer className="py-8">
      <main className="max-w-3xl space-y-6 text-ink">
        <header className="border-b border-line pb-6">
          <p className="text-[13px] font-medium text-muted">
            Subh Tools / Disclaimer
          </p>
          <h1 className="mt-2 font-heading tracking-tight text-4xl font-medium">Disclaimer</h1>
        </header>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Independent service
          </h2>
          <p>
            Subh Tools is an independent helper site. It is not affiliated with,
            endorsed by, or operated by any government body, exam authority,
            university, or recruitment board. Government names identify the
            exams only and do not imply an official connection.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Check official notifications
          </h2>
          <p>
            Photo, signature, PDF, document, and age values on exam-specific
            pages are clearly marked EXAMPLE placeholders until checked against
            the current official notification. Requirements can change between
            exams and application cycles. Always confirm sizes, file ranges,
            documents, cut-off dates, and eligibility on the official exam
            website before applying.
          </p>
          <p>
            Start from the{" "}
            <Link
              href="/exams"
              className="text-accent underline underline-offset-2"
            >
              exam pages
            </Link>{" "}
            to see each example source link and its last-checked date.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            No application or eligibility decision
          </h2>
          <p>
            The tools prepare files and calculate dates in your browser. They
            do not submit an application, assess a candidate, or guarantee
            acceptance by a portal. Review each output and make the final
            decision using the official instructions.
          </p>
        </section>
      </main>
    </PageContainer>
  );
}
