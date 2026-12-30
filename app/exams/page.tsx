import PageContainer from "@/components/layout/PageContainer";
import Link from "next/link";
import { exams } from "@/data/exams";
import { generateCanonicalMetadata } from "@/lib/seo";

export const metadata = generateCanonicalMetadata("/exams");

export default function ExamsPage() {
  return (
    <PageContainer className="py-8">
      <main className="text-ink">
        <header className="mb-8 border-b-2 border-ink pb-4">
          <p className="font-mono text-xs uppercase tracking-wide text-muted">
            Subh Tools / Exams
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold">
            Exam-specific tools
          </h1>
          <p className="mt-2 max-w-2xl text-muted">
            Choose an exam to see example photo, signature, PDF, and age
            settings. Check the current notification before using any value.
          </p>
        </header>

        <p
          role="note"
          className="mb-6 border-2 border-warn bg-surface px-4 py-3 text-sm"
        >
          <strong className="font-mono uppercase text-warn">
            Example values
          </strong>
          <span className="mt-1 block">
            Values on these exam pages are placeholders until verified against
            official notifications.
          </span>
        </p>

        <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {exams.map((exam) => (
            <li
              key={exam.slug}
              id={exam.slug}
              className="border-t border-line"
            >
              <h2 className="pt-4 font-heading text-lg font-semibold">
                {exam.shortName}
              </h2>
              <p className="mt-1 text-sm text-muted">{exam.name}</p>
              <ul className="mt-3 space-y-2 pb-5 text-sm">
                <li>
                  <Link
                    href={`/exams/${exam.slug}/photo-resizer`}
                    className="text-accent underline underline-offset-2"
                  >
                    Photo size and resizer
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/exams/${exam.slug}/signature-resizer`}
                    className="text-accent underline underline-offset-2"
                  >
                    Signature size and resizer
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/exams/${exam.slug}/pdf-compress`}
                    className="text-accent underline underline-offset-2"
                  >
                    PDF size and compression
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/exams/${exam.slug}/age-calculator`}
                    className="text-accent underline underline-offset-2"
                  >
                    Age rule and calculator
                  </Link>
                </li>
              </ul>
            </li>
          ))}
        </ul>
      </main>
    </PageContainer>
  );
}
