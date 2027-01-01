"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import AdSlot from "@/components/ads/AdSlot";
import { useEmbedded } from "./EmbeddedContext";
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
  const embedded = useEmbedded();

  if (embedded) {
    return (
      <div className="anim-rise">
        <h3 className="font-heading text-3xl font-medium leading-tight tracking-tight">
          {title}
        </h3>
        <p className="mt-1 max-w-2xl text-base text-muted">{intro}</p>
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
          <div className="min-w-0 space-y-6">{controls}</div>
          <div className="min-w-0 space-y-4 rounded-[20px] bg-background p-5">
            {result}
          </div>
        </div>
      </div>
    );
  }

  return (
    <PageContainer className="py-8">
      <main className="text-ink">
        {breadcrumbs}
        <header className="mb-8 border-b border-line pb-6">
          <p className="text-sm font-medium text-muted">{sectionLabel}</p>
          <h1 className="mt-2 font-heading text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-base text-muted sm:text-lg">{intro}</p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
          <section
            aria-label="Controls"
            className="min-w-0 space-y-6 rounded-[26px] border border-line bg-surface p-5 sm:p-7"
          >
            {controls}
          </section>
          <section
            aria-label="Result"
            className="min-w-0 space-y-4 rounded-[26px] border border-line bg-surface p-5 sm:p-7"
          >
            {result}
          </section>
        </div>

        <div className="mt-10">
          <AdSlot format="banner" />
        </div>

        {guide && (
          <section
            aria-label="Guide and common questions"
            className="mt-10 border-t border-line pt-6"
          >
            {guide}
          </section>
        )}

        <div className="mt-10">
          <AdSlot format="rectangle" />
        </div>

        {toolSlug && exams.length > 0 && (
          <nav
            aria-label="Exam-specific pages"
            className="mt-10 border-t border-line pt-6"
          >
            <h2 className="font-heading text-2xl font-medium tracking-tight">
              {sectionLabel} by exam
            </h2>
            <ul className="mt-4 flex flex-wrap gap-3">
              {exams.map((exam) => (
                <li key={exam.slug}>
                  <Link
                    href={`/exams/${exam.slug}/${toolSlug}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-5 text-sm font-medium transition hover:-translate-y-0.5 hover:border-sage hover:bg-sage hover:text-sage-ink"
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
