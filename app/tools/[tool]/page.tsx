import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PhotoResizer from "@/components/tools/PhotoResizer";
import SignatureResizer from "@/components/tools/SignatureResizer";
import PdfMerge from "@/components/tools/PdfMerge";
import PdfCompress from "@/components/tools/PdfCompress";
import PassportPhotoMaker from "@/components/tools/PassportPhotoMaker";
import AgeCalculator from "@/components/tools/AgeCalculator";
import ImageKbConverter from "@/components/tools/ImageKbConverter";
import ImageToPdf from "@/components/tools/ImageToPdf";
import DateDifference from "@/components/tools/DateDifference";
import ToolLayout from "@/components/layout/ToolLayout";
import { tools } from "@/data/tools";
import { generateCanonicalMetadata } from "@/lib/seo";

const legacyToolSlugs = ["resize-photo", "resize-signature"];

type ToolEntry = {
  slug: string;
  name: string;
  shortDescription: string;
  searchTitle: string;
};

const resolveToolSlug = (slug: string) => {
  if (slug === "resize-photo") {
    return "photo-resizer";
  }
  if (slug === "resize-signature") {
    return "signature-resizer";
  }
  return slug;
};

function findTool(slug: string): ToolEntry | undefined {
  const resolvedSlug = resolveToolSlug(slug);
  return tools.find((tool) => tool.slug === resolvedSlug);
}

export function generateStaticParams() {
  return [
    ...tools.map(({ slug }) => ({ tool: slug })),
    ...legacyToolSlugs.map((tool) => ({ tool })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tool: string }>;
}): Promise<Metadata> {
  const { tool: slug } = await params;
  const tool = findTool(slug);

  if (!tool) {
    return {};
  }

  return {
    title: tool.searchTitle,
    description: tool.shortDescription,
    ...generateCanonicalMetadata(`/tools/${tool.slug}`),
  };
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ tool: string }>;
}) {
  const { tool: slug } = await params;
  const tool = findTool(slug);

  if (!tool) {
    notFound();
  }
  if (tool.slug === "photo-resizer") {
    return <PhotoResizer />;
  }
  if (tool.slug === "signature-resizer") {
    return <SignatureResizer />;
  }
  if (tool.slug === "pdf-merge") {
    return <PdfMerge />;
  }
  if (tool.slug === "pdf-compress") {
    return <PdfCompress />;
  }
  if (tool.slug === "passport-photo-maker") {
    return <PassportPhotoMaker />;
  }
  if (tool.slug === "age-calculator") {
    return <AgeCalculator />;
  }
  if (tool.slug === "image-kb-converter") {
    return <ImageKbConverter />;
  }
  if (tool.slug === "image-to-pdf") {
    return <ImageToPdf />;
  }
  if (tool.slug === "date-difference") {
    return <DateDifference />;
  }

  return (
    <ToolLayout
      title={tool.name}
      intro={tool.shortDescription}
      sectionLabel="Tools"
      controls={
        <p className="rounded-2xl border border-line bg-surface p-4 text-sm">
          This tool will be added in a later phase.
        </p>
      }
      result={
        <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-muted">
          The tool preview will appear here.
        </p>
      }
    />
  );
}
