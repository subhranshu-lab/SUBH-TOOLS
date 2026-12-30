import type { ReactNode } from "react";
import Link from "next/link";
import AdSlot from "@/components/ads/AdSlot";
import PageContainer from "./PageContainer";
import { exams } from "@/data/exams";
import type { ExamToolSlug } from "@/lib/seo";

type ToolLayoutProps = {
  title: string;
  intro: string;
  controls: ReactNode;
  result: ReactNode;
  guide?: ReactNode;
  sectionLabel?: string;
  breadcrumbs?: ReactNode;
  toolSlug?: ExamToolSlug;
};

export default function ToolLayout({
  title,
  intro,
  controls,
  result,
  guide,
  sectionLabel = "Image tools",
  breadcrumbs,
  toolSlug,
}: ToolLayoutProps) {
  return (
    <PageContainer className="py-8">
      <main className="text-ink">
        {breadcrumbs}
        <header className="mb-8 border-b-2 border-ink pb-4">
          <p className="font-mono text-xs uppercase tracking-wide text-muted">
            Subh Tools / {sectionLabel}
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold">{title}</h1>
          <p className="mt-2 max-w-2xl text-base text-muted">{intro}</p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
          <section aria-label="Controls" className="min-w-0 space-y-6">
            {controls}
          </section>
          <section aria-label="Result" className="min-w-0 space-y-4">
            {result}
          </section>
        </div>

        <div className="mt-8">
          <AdSlot format="banner" />
        </div>

        {guide && (
          <section
            aria-label="Guide and common questions"
            className="mt-8 border-t border-line pt-5"
          >
            {guide}
          </section>
        )}

        <div className="mt-8">
          <AdSlot format="rectangle" />
        </div>

        {toolSlug && exams.length > 0 && (
          <nav
            aria-label="Exam-specific pages"
            className="mt-8 border-t border-line pt-5"
          >
            <h2 className="font-heading text-lg font-semibold">
              {sectionLabel} by exam
            </h2>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {exams.map((exam) => (
                <li key={exam.slug}>
                  <Link
                    href={`/exams/${exam.slug}/${toolSlug}`}
                    className="text-accent underline underline-offset-2"
                  >
                    {exam.shortName}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </main>
    </PageContainer>
  );
}
