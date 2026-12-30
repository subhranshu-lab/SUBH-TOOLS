import AdSlot from "@/components/ads/AdSlot";
import PageContainer from "@/components/layout/PageContainer";
import ToolCardGrid from "@/components/tools/ToolCardGrid";
import { generateCanonicalMetadata } from "@/lib/seo";

export const metadata = generateCanonicalMetadata("/");

export default function Home() {
  return (
    <PageContainer className="py-8 sm:py-12">
      <main className="space-y-10">
        <section aria-labelledby="home-title" className="max-w-3xl">
          <p className="font-mono text-xs uppercase tracking-wide text-muted">
            Free tools for Indian exam and job forms
          </p>
          <h1
            id="home-title"
            className="mt-3 font-heading text-3xl font-bold leading-tight sm:text-4xl"
          >
            Get your exam form files ready.
          </h1>
          <p className="mt-3 max-w-2xl text-base text-muted sm:text-lg">
            Resize photos and signatures, work with PDFs, and check your age
            for application forms.
          </p>
          <p className="mt-5 inline-block border border-line bg-surface px-3 py-2 text-sm text-ink">
            Your files never leave your device.
          </p>
        </section>

        <section id="tools" aria-labelledby="tools-title">
          <div className="mb-4 border-b border-line pb-3">
            <h2
              id="tools-title"
              className="font-heading text-2xl font-semibold"
            >
              Tools for exam forms
            </h2>
          </div>
          <ToolCardGrid />
        </section>

        <AdSlot format="banner" />
      </main>
    </PageContainer>
  );
}
