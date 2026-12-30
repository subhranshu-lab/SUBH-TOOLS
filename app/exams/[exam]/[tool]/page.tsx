import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import ExamToolSeoContent from "@/components/exams/ExamToolSeoContent";
import AgeCalculator from "@/components/tools/AgeCalculator";
import PdfCompress from "@/components/tools/PdfCompress";
import PhotoResizer from "@/components/tools/PhotoResizer";
import SignatureResizer from "@/components/tools/SignatureResizer";
import { exams } from "@/data/exams";
import {
  buildExamPageContent,
  examToolSlugs,
  generateExamMetadata,
  getExamBreadcrumbs,
  type ExamToolSlug,
} from "@/lib/seo";

type RouteParams = {
  exam: string;
  tool: string;
};

function getExamPageData({ exam: examSlug, tool: toolSlug }: RouteParams) {
  const exam = exams.find((entry) => entry.slug === examSlug);
  if (
    !exam ||
    !(examToolSlugs as readonly string[]).includes(toolSlug)
  ) {
    return null;
  }

  const tool = toolSlug as ExamToolSlug;
  return {
    exam,
    tool,
    content: buildExamPageContent(exam, tool),
  };
}

export function generateStaticParams() {
  return exams.flatMap((exam) =>
    examToolSlugs.map((tool) => ({ exam: exam.slug, tool })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const pageData = getExamPageData(await params);
  return pageData ? generateExamMetadata(pageData.content) : {};
}

export default async function ExamToolPage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const pageData = getExamPageData(await params);
  if (!pageData) {
    notFound();
  }

  const { exam, tool, content } = pageData;
  const breadcrumbItems = getExamBreadcrumbs(exam, tool);
  const breadcrumbs = <Breadcrumbs items={breadcrumbItems} />;
  const seoContent = (
    <ExamToolSeoContent
      exam={exam}
      tool={tool}
      content={content}
      breadcrumbs={breadcrumbItems}
    />
  );

  if (tool === "photo-resizer" && exam.photo) {
    return (
      <PhotoResizer
        key={exam.slug}
        examName={exam.shortName}
        initialSpec={exam.photo}
        seoContent={seoContent}
        breadcrumbs={breadcrumbs}
      />
    );
  }
  if (tool === "signature-resizer" && exam.signature) {
    return (
      <SignatureResizer
        key={exam.slug}
        examName={exam.shortName}
        initialSpec={exam.signature}
        seoContent={seoContent}
        breadcrumbs={breadcrumbs}
      />
    );
  }
  if (tool === "pdf-compress" && exam.pdf) {
    return (
      <PdfCompress
        key={exam.slug}
        examName={exam.shortName}
        initialTargetKB={exam.pdf.maxKB}
        seoContent={seoContent}
        breadcrumbs={breadcrumbs}
      />
    );
  }
  if (tool === "age-calculator" && exam.ageRule) {
    return (
      <AgeCalculator
        key={exam.slug}
        examName={exam.shortName}
        initialAgeRule={exam.ageRule}
        seoContent={seoContent}
        breadcrumbs={breadcrumbs}
      />
    );
  }

  notFound();
}
