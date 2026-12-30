import { afterEach, describe, expect, it } from "vitest";
import { exams } from "../data/exams";
import {
  buildExamPageContent,
  examToolSlugs,
  generateExamMetadata,
  generateCanonicalMetadata,
  generateSitemapEntries,
  getExamStructuredData,
} from "./seo";

const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

afterEach(() => {
  if (originalSiteUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  } else {
    process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
  }
});

describe("exam SEO content", () => {
  it("creates distinct body content for every exam and tool combination", () => {
    const pages = exams.flatMap((exam) =>
      examToolSlugs.map((tool) => {
        const content = buildExamPageContent(exam, tool);
        return [
          content.title,
          content.description,
          content.guide,
          ...content.steps,
          ...content.specRows.map(({ label, value }) => `${label} ${value}`),
          ...content.faqs.flatMap(({ question, answer }) => [question, answer]),
        ].join(" ");
      }),
    );

    expect(pages).toHaveLength(24);
    expect(new Set(pages).size).toBe(pages.length);
  });

  it("creates FAQPage and HowTo structured data with all four FAQ entries", () => {
    const exam = exams[0];
    const content = buildExamPageContent(exam, "photo-resizer");
    const structuredData = getExamStructuredData(exam, content);

    expect(structuredData.faq["@type"]).toBe("FAQPage");
    expect(structuredData.faq.mainEntity).toHaveLength(4);
    expect(structuredData.howTo["@type"]).toBe("HowTo");
    expect(structuredData.howTo.step).toHaveLength(4);
  });

  it("uses NEXT_PUBLIC_SITE_URL for canonical URLs and sitemap entries", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://tools.example.test/";
    const exam = exams[0];
    const content = buildExamPageContent(exam, "photo-resizer");
    const metadata = generateExamMetadata(content);
    const aboutMetadata = generateCanonicalMetadata("/about");
    const toolMetadata = generateCanonicalMetadata("/tools/photo-resizer");
    const sitemapUrls = generateSitemapEntries().map(({ url }) => url);

    expect(metadata.alternates?.canonical).toBe(
      "https://tools.example.test/exams/ssc-cgl/photo-resizer",
    );
    expect(sitemapUrls).toContain("https://tools.example.test/");
    expect(aboutMetadata.alternates?.canonical).toBe(
      "https://tools.example.test/about",
    );
    expect(toolMetadata.alternates?.canonical).toBe(
      "https://tools.example.test/tools/photo-resizer",
    );
    expect(sitemapUrls).toContain(
      "https://tools.example.test/exams/ssc-cgl/photo-resizer",
    );
    expect(sitemapUrls.every((url) => url.startsWith("https://tools.example.test/"))).toBe(true);
  });
});
