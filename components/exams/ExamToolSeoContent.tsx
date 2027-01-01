import Link from "next/link";
import { exams, type ExamSpec } from "@/data/exams";
import AdSlot from "@/components/ads/AdSlot";
import { getContactEmail, isContactEmailConfigured } from "@/lib/contact";
import {
  getExampleBannerText,
  getExamStructuredData,
  getSiteUrl,
  type BreadcrumbItem,
  type ExamPageContent,
  type ExamToolSlug,
  examToolSlugs,
} from "@/lib/seo";

const toolLabels: Record<ExamToolSlug, string> = {
  "photo-resizer": "Photo resizer",
  "signature-resizer": "Signature resizer",
  "pdf-compress": "PDF compressor",
  "age-calculator": "Age calculator",
};

function JsonLd({ value }: { value: Record<string, unknown> }) {
  const json = JSON.stringify(value).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}

export default function ExamToolSeoContent({
  exam,
  tool,
  content,
  breadcrumbs,
}: {
  exam: ExamSpec;
  tool: ExamToolSlug;
  content: ExamPageContent;
  breadcrumbs: BreadcrumbItem[];
}) {
  const structuredData = getExamStructuredData(exam, content);
  const relatedExamPages = examToolSlugs.map((relatedTool) => ({
    tool: relatedTool,
    href: `/exams/${exam.slug}/${relatedTool}`,
  }));
  const relatedExams = exams.filter(
    (relatedExam) => relatedExam.slug !== exam.slug,
  );

  const breadcrumbData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href ? { item: new URL(item.href, getSiteUrl()).toString() } : {}),
    })),
  };

  return (
    <>
      <section className="space-y-6">
        {exam.isExample && (
          <p
            role="note"
            className="rounded-2xl border border-warn bg-warn-bg px-4 py-3 text-sm text-ink"
          >
            <strong className="font-medium text-warn">
              Example values
            </strong>
            <span className="mt-1 block">{getExampleBannerText()}</span>
          </p>
        )}

        <section>
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            How to use this {toolLabels[tool]} page
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-muted">{content.guide}</p>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
            {content.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            {exam.shortName} example specifications
          </h2>
          <p className="mt-1 text-sm text-muted">
            Each value below is an unverified example.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <tbody>
                {content.specRows.map(({ label, value }) => (
                  <tr key={label} className="border-t border-line">
                    <th scope="row" className="py-2 pr-4 font-medium">
                      {label}
                    </th>
                    <td className="py-2 font-medium tabular-nums">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <AdSlot format="in-article" />

        <section>
          <h2 className="font-heading tracking-tight text-2xl font-medium">
            Questions about {exam.shortName}
          </h2>
          <dl className="mt-3 divide-y divide-line border-y border-line">
            {content.faqs.map(({ question, answer }) => (
              <div key={question} className="py-3">
                <dt className="font-medium">{question}</dt>
                <dd className="mt-1 text-sm text-muted">{answer}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="space-y-2 text-sm">
          <p>
            Official source:{" "}
            <a
              href={exam.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center text-accent underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              {exam.shortName} official website
            </a>
          </p>
          <p className="text-muted">
            Last checked:{" "}
            <time dateTime={exam.lastChecked}>{exam.lastChecked}</time>
          </p>
          <p>
            <a
              href={`mailto:${getContactEmail()}?subject=${encodeURIComponent(`Report a wrong size: ${exam.shortName}`)}&body=${encodeURIComponent(`Page URL: ${new URL(content.path, getSiteUrl()).toString()}\n\nPlease describe the value that needs checking.`)}`}
              className="inline-flex min-h-11 items-center text-accent underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              Report a wrong size
            </a>{" "}
            <span className="text-muted">
              or email {getContactEmail()}
              {!isContactEmailConfigured() &&
                " (placeholder; site owner email not configured)"}.
            </span>
          </p>
        </section>

        <nav aria-label="Related exam pages">
          <h2 className="font-heading tracking-tight text-xl font-medium">
            More {exam.shortName} tools
          </h2>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {relatedExamPages
              .filter((page) => page.tool !== tool)
              .map((page) => (
                <li key={page.tool}>
                  <Link
                    href={page.href}
                    className="text-accent underline underline-offset-2"
                  >
                    {toolLabels[page.tool]}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>

        <nav aria-label={`Other ${toolLabels[tool]} exam pages`}>
          <h2 className="font-heading tracking-tight text-xl font-medium">
            {toolLabels[tool]} pages for other exams
          </h2>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {relatedExams.map((relatedExam) => (
              <li key={relatedExam.slug}>
                <Link
                  href={`/exams/${relatedExam.slug}/${tool}`}
                  className="text-accent underline underline-offset-2"
                >
                  {toolLabels[tool]} for {relatedExam.shortName}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      <JsonLd value={structuredData.faq} />
      <JsonLd value={structuredData.howTo} />
      <JsonLd value={breadcrumbData} />
    </>
  );
}
