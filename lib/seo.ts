import type { Metadata, MetadataRoute } from "next";
import { exams, type ExamSpec } from "../data/exams";
import { tools } from "../data/tools";

export const examToolSlugs = [
  "photo-resizer",
  "signature-resizer",
  "pdf-compress",
  "age-calculator",
] as const;

export type ExamToolSlug = (typeof examToolSlugs)[number];

export type ExamFaq = {
  question: string;
  answer: string;
};

export type ExamPageContent = {
  title: string;
  description: string;
  path: string;
  toolName: string;
  guide: string;
  steps: string[];
  specRows: Array<{ label: string; value: string }>;
  faqs: ExamFaq[];
};

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

const exampleBanner =
  "EXAMPLE values only. These values are placeholders until verified against the official exam notification. Always confirm sizes and dates in the official notification.";

export function getSiteUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const candidate = configuredUrl || "https://subhtools.example";
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error(
      "NEXT_PUBLIC_SITE_URL must be an absolute URL, such as https://your-domain.example.",
    );
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("NEXT_PUBLIC_SITE_URL must use HTTP or HTTPS.");
  }
  return url.origin;
}

export function getCanonicalUrl(path: string): string {
  return new URL(path, getSiteUrl()).toString();
}

export function generateCanonicalMetadata(path: string): Metadata {
  return { alternates: { canonical: getCanonicalUrl(path) } };
}

function requireSpec<T>(value: T | undefined, field: string): T {
  if (!value) {
    throw new Error(`The example exam data is missing its ${field} specification.`);
  }
  return value;
}

function getToolName(tool: ExamToolSlug): string {
  const toolEntry = tools.find((entry) => entry.slug === tool);
  if (!toolEntry) {
    throw new Error(`The tool "${tool}" is missing from data/tools.ts.`);
  }
  return toolEntry.name;
}

export function buildExamPageContent(
  exam: ExamSpec,
  tool: ExamToolSlug,
): ExamPageContent {
  const toolName = getToolName(tool);
  const examLabel = exam.shortName;
  const path = `/exams/${exam.slug}/${tool}`;

  if (tool === "photo-resizer" || tool === "signature-resizer") {
    const photo = tool === "photo-resizer";
    const spec = requireSpec(
      photo ? exam.photo : exam.signature,
      photo ? "photo" : "signature",
    );
    const name = photo ? "photo" : "signature";
    const title = `Resize ${photo ? "Photo" : "Signature"} for ${examLabel} (${spec.maxKB}KB, ${spec.widthPx}x${spec.heightPx})`;
    const description = `${examLabel} example ${name} size: ${spec.widthPx}x${spec.heightPx} pixels and ${spec.minKB}-${spec.maxKB} KB. Placeholder values; confirm the official notification.`;

    return {
      title,
      description,
      path,
      toolName,
      guide: `Set the ${name} to ${spec.widthPx} × ${spec.heightPx} pixels. Keep the saved JPEG between ${spec.minKB} KB and ${spec.maxKB} KB if those example limits match the official notice. Upload the image, position the ${photo ? "face" : "signature"} in the preview, and download the result.`,
      steps: [
        `Choose a clear ${name} image from your device.`,
        `Set the output to ${spec.widthPx} × ${spec.heightPx} pixels and check the ${spec.minKB}–${spec.maxKB} KB example range.`,
        `Adjust the crop so the ${photo ? "face is centred" : "signature is fully visible"}.`,
        `Download the JPEG and compare it with the current ${examLabel} notification.`,
      ],
      specRows: [
        { label: "Width", value: `${spec.widthPx} px` },
        { label: "Height", value: `${spec.heightPx} px` },
        { label: "File size range", value: `${spec.minKB}–${spec.maxKB} KB` },
        { label: "Output format", value: "JPEG" },
      ],
      faqs: [
        {
          question: `What ${name} size is shown for ${examLabel}?`,
          answer: `This example uses ${spec.widthPx} × ${spec.heightPx} pixels and a ${spec.minKB}–${spec.maxKB} KB range. These are placeholders, not verified ${examLabel} requirements.`,
        },
        {
          question: `How do I prepare this ${name}?`,
          answer: `Upload the file, set ${spec.widthPx} pixels wide and ${spec.heightPx} pixels high, then adjust the crop before downloading the JPEG.`,
        },
        {
          question: `What if the file is larger than ${spec.maxKB} KB?`,
          answer: `Check that the pixel dimensions are right first. The resizer can lower JPEG quality to meet the example maximum of ${spec.maxKB} KB; confirm the accepted range in your notice.`,
        },
        {
          question: `Are these ${examLabel} ${name} rules official?`,
          answer: `No. This page contains EXAMPLE values only. Use the linked official source and the current ${examLabel} notification to verify every size before applying.`,
        },
      ],
    };
  }

  if (tool === "pdf-compress") {
    const spec = requireSpec(exam.pdf, "PDF");
    const docs = spec.docs.join(", ");
    const title = `Compress PDF for ${examLabel} (${spec.maxKB}KB example limit)`;
    return {
      title,
      description: `${examLabel} example PDF size limit: ${spec.maxKB} KB. Example document list: ${docs}. Check the official notification before uploading.`,
      path,
      toolName,
      guide: `This example page shows a ${spec.maxKB} KB maximum and lists ${docs}. Select the target size in the PDF tool, compress a copy, and check its final size and readability before uploading.`,
      steps: [
        `Check whether the ${examLabel} form asks for one of these example documents: ${docs}.`,
        `Choose the PDF and enter a target no higher than the example ${spec.maxKB} KB limit.`,
        "Review the page count, file size, and rasterized text warning.",
        `Download the result only after checking the current ${examLabel} notice.`,
      ],
      specRows: [
        { label: "Example maximum PDF size", value: `${spec.maxKB} KB` },
        { label: "Example documents", value: docs },
        { label: "Processing", value: "In this browser" },
        {
          label: "Text after compression",
          value: "Pages become images; text is not selectable",
        },
      ],
      faqs: [
        {
          question: `What PDF limit is shown for ${examLabel}?`,
          answer: `The example target is ${spec.maxKB} KB. It is not a verified ${examLabel} upload limit.`,
        },
        {
          question: `Which documents are listed in this ${examLabel} example?`,
          answer: `The placeholder list is ${docs}. The actual required documents can change by notification.`,
        },
        {
          question: "Can I still select text after compressing?",
          answer:
            "No. Compression renders pages into images, so text in the output PDF cannot be selected or searched.",
        },
        {
          question: `Where can I verify the ${examLabel} PDF rules?`,
          answer:
            "Open the official source link on this page and check the latest application instructions. The size and document list here are examples.",
        },
      ],
    };
  }

  const spec = requireSpec(exam.ageRule, "age");
  const title = `Age Calculator for ${examLabel} (${spec.min}–${spec.max} years as on ${spec.asOn})`;
  return {
    title,
    description: `${examLabel} example age range: ${spec.min} to ${spec.max} years as on ${spec.asOn}. Placeholder values only; check the official notification.`,
    path,
    toolName,
    guide: `This example uses an age range of ${spec.min} to ${spec.max} years as on ${spec.asOn}. Enter your date of birth and compare the result with the official ${examLabel} age rule. Category relaxation is not assumed here.`,
    steps: [
      `Enter your date of birth for the ${examLabel} application.`,
      `Set the example “age as on” date to ${spec.asOn}.`,
      `Compare your completed age in years with the example minimum ${spec.min} and maximum ${spec.max}.`,
      "Check the official notification for the correct cut-off date and category relaxation.",
    ],
    specRows: [
      { label: "Example minimum age", value: `${spec.min} years` },
      { label: "Example maximum age", value: `${spec.max} years` },
      { label: "Example age as on", value: spec.asOn },
      { label: "Category relaxation", value: "Not included in this example" },
    ],
    faqs: [
      {
        question: `What age range is shown for ${examLabel}?`,
        answer: `This example shows ${spec.min} to ${spec.max} years as on ${spec.asOn}. It is placeholder data, not a confirmed ${examLabel} rule.`,
      },
      {
        question: `What date should I use for ${examLabel} age?`,
        answer: `The sample cut-off is ${spec.asOn}. Replace it with the date stated in the current official notification.`,
      },
      {
        question: "Does the calculator include category relaxation?",
        answer:
          "You can enter a relaxation in the calculator, but this page does not assume a category or relaxation amount. Check the notice that applies to you.",
      },
      {
        question: `Where do I confirm the ${examLabel} age limit?`,
        answer:
          "Use the official source link and current notification listed below. The age values on this page are examples only.",
      },
    ],
  };
}

export function getExamBreadcrumbs(
  exam: ExamSpec,
  tool: ExamToolSlug,
): BreadcrumbItem[] {
  return [
    { label: "Home", href: "/" },
    { label: "Exams", href: "/exams" },
    { label: exam.shortName, href: `/exams#${exam.slug}` },
    { label: getToolName(tool) },
  ];
}

export function generateExamMetadata(content: ExamPageContent): Metadata {
  const canonical = getCanonicalUrl(content.path);
  return {
    title: content.title,
    description: content.description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      title: content.title,
      description: content.description,
      url: canonical,
      siteName: "Subh Tools",
    },
  };
}

export function getExamStructuredData(
  exam: ExamSpec,
  content: ExamPageContent,
): { faq: Record<string, unknown>; howTo: Record<string, unknown> } {
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: content.faqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
  const howTo = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: content.title,
    description: content.guide,
    step: content.steps.map((text, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: `Step ${index + 1}`,
      text,
    })),
    url: getCanonicalUrl(content.path),
    publisher: { "@type": "Organization", name: "Subh Tools" },
    about: exam.shortName,
  };
  return { faq, howTo };
}

export function getExampleBannerText(): string {
  return exampleBanner;
}

export function generateSitemapEntries(): MetadataRoute.Sitemap {
  const staticPaths = [
    "/",
    "/exams",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
    "/disclaimer",
    ...tools.map((tool) => `/tools/${tool.slug}`),
  ];
  const staticEntries = staticPaths.map((path) => ({
    url: getCanonicalUrl(path),
    changeFrequency: "monthly" as const,
    priority: path === "/" ? 1 : 0.6,
  }));
  const examEntries = exams.flatMap((exam) =>
    examToolSlugs.map((tool) => ({
      url: getCanonicalUrl(`/exams/${exam.slug}/${tool}`),
      lastModified: exam.lastChecked,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  );
  return [...staticEntries, ...examEntries];
}
