import AdSlot from "@/components/ads/AdSlot";
import Hero from "@/components/home/Hero";
import HomeWorkspace from "@/components/home/HomeWorkspace";
import PageContainer from "@/components/layout/PageContainer";
import ToolCardGrid from "@/components/tools/ToolCardGrid";
import { generateCanonicalMetadata } from "@/lib/seo";

export const metadata = generateCanonicalMetadata("/");

export default function Home() {
  return (
    <main>
      <PageContainer>
        <Hero />
      </PageContainer>

      <HomeWorkspace />

      <section id="tools" aria-labelledby="tools-title" className="scroll-mt-4 pb-14 md:pb-[72px]">
        <PageContainer>
          <h2
            id="tools-title"
            className="font-heading text-[clamp(34px,4.6vw,52px)] font-medium leading-[1.05] tracking-tight"
          >
            All tools
          </h2>
          <p className="mb-6 mt-3 max-w-[56ch] text-muted">
            Every tool has its own page, with a short guide for filling in your
            form.
          </p>
          <ToolCardGrid />
          <div className="mt-12">
            <AdSlot format="banner" />
          </div>
        </PageContainer>
      </section>
    </main>
  );
}
