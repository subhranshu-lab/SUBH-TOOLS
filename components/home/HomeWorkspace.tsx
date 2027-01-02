"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EmbeddedProvider } from "@/components/layout/EmbeddedContext";
import PageContainer from "@/components/layout/PageContainer";
import AgeCalculator from "@/components/tools/AgeCalculator";
import PassportPhotoMaker from "@/components/tools/PassportPhotoMaker";
import PdfMerge from "@/components/tools/PdfMerge";
import PhotoResizer from "@/components/tools/PhotoResizer";
import SignatureResizer from "@/components/tools/SignatureResizer";
import { exams, type ExamSpec } from "@/data/exams";

type ToolId = "photo" | "signature" | "pdf" | "passport" | "age";

const tabs: { id: ToolId; label: string }[] = [
  { id: "photo", label: "Photo" },
  { id: "signature", label: "Signature" },
  { id: "pdf", label: "PDF merge" },
  { id: "passport", label: "Passport photo" },
  { id: "age", label: "Age" },
];

function ActiveTool({ tool, exam }: { tool: ToolId; exam?: ExamSpec }) {
  switch (tool) {
    case "photo":
      return (
        <PhotoResizer
          key={`photo-${exam?.slug ?? "none"}`}
          examName={exam?.photo ? exam.shortName : undefined}
          initialSpec={exam?.photo}
        />
      );
    case "signature":
      return (
        <SignatureResizer
          key={`signature-${exam?.slug ?? "none"}`}
          examName={exam?.signature ? exam.shortName : undefined}
          initialSpec={exam?.signature}
        />
      );
    case "pdf":
      return <PdfMerge />;
    case "passport":
      return <PassportPhotoMaker />;
    case "age":
      return (
        <AgeCalculator
          key={`age-${exam?.slug ?? "none"}`}
          examName={exam?.ageRule ? exam.shortName : undefined}
          initialAgeRule={exam?.ageRule}
        />
      );
  }
}

export default function HomeWorkspace() {
  const [tool, setTool] = useState<ToolId>("photo");
  const [examSlug, setExamSlug] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const segRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLElement>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const exam = exams.find((item) => item.slug === examSlug);

  const measure = useCallback(() => {
    const selected = segRef.current?.querySelector<HTMLElement>(
      '[aria-selected="true"]',
    );
    const marker = indicatorRef.current;
    if (selected && marker) {
      marker.style.width = `${selected.offsetWidth}px`;
      marker.style.transform = `translateX(${selected.offsetLeft}px)`;
    }
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    if (document.fonts?.ready) {
      document.fonts.ready.then(measure).catch(() => undefined);
    }
    return () => window.removeEventListener("resize", measure);
  }, [tool, measure]);

  useEffect(() => {
    return () => window.clearTimeout(toastTimer.current);
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2600);
  };

  const loadExam = (spec: ExamSpec) => {
    setExamSlug(spec.slug);
    setTool("photo");
    showToast(`${spec.shortName} example sizes loaded`);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    workspaceRef.current?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <>
      <section
        id="try"
        ref={workspaceRef}
        aria-labelledby="try-title"
        className="scroll-mt-4 bg-band py-[72px]"
      >
        <PageContainer>
          <h2
            id="try-title"
            className="font-heading text-[clamp(34px,4.6vw,52px)] font-medium leading-[1.05] tracking-tight"
          >
            Try it on your own file
          </h2>
          <p className="mb-0 mt-[10px] max-w-[56ch] text-muted">
            Each tool opens with a sample so you can see it work. Choose your own
            file and the result updates as you change the numbers.
          </p>

          <div
            ref={segRef}
            role="tablist"
            aria-label="Tools"
            className="relative mt-7 inline-flex max-w-full overflow-x-auto rounded-full border border-line bg-surface p-[5px]"
          >
            <span
              ref={indicatorRef}
              aria-hidden="true"
              className="absolute bottom-[5px] top-[5px] left-0 w-0 rounded-full bg-sage transition-[transform,width] duration-[350ms] ease-[cubic-bezier(.2,.7,.2,1)]"
            />
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={tool === item.id}
                aria-controls="tool-panel"
                onClick={() => setTool(item.id)}
                className={`relative shrink-0 whitespace-nowrap rounded-full px-[18px] py-2.5 text-[15px] font-medium ${
                  tool === item.id ? "text-sage-ink" : "text-muted hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div
            id="tool-panel"
            role="tabpanel"
            aria-labelledby={`tab-${tool}`}
            className="mt-[26px] rounded-[26px] border border-line bg-surface p-[clamp(18px,3vw,34px)]"
          >
            <EmbeddedProvider value={true}>
              <ActiveTool tool={tool} exam={exam} />
            </EmbeddedProvider>
          </div>
        </PageContainer>
      </section>

      <section aria-labelledby="exams-title" className="pb-10 pt-[72px]">
        <PageContainer>
          <h2
            id="exams-title"
            className="font-heading text-[clamp(34px,4.6vw,52px)] font-medium leading-[1.05] tracking-tight"
          >
            Starting from an exam?
          </h2>
          <p className="mb-0 mt-[10px] max-w-[56ch] text-muted">
            Pick yours and the photo tool opens with that form&apos;s sizes. These
            numbers are examples until each one is checked against its official
            notification.
          </p>
          <ul className="mt-[22px] flex flex-wrap gap-3">
            {exams.map((spec) => (
              <li key={spec.slug}>
                <button
                  type="button"
                  onClick={() => loadExam(spec)}
                  className="inline-flex items-center rounded-full border border-line bg-surface px-[22px] py-3 text-[16px] font-medium transition hover:-translate-y-0.5 hover:border-sage hover:bg-sage hover:text-sage-ink [&:hover_small]:text-sage-ink"
                >
                  {spec.shortName}
                  {spec.photo && (
                    <small className="ml-2 text-[13px] font-normal text-muted">
                      {spec.photo.maxKB} KB
                    </small>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </PageContainer>
      </section>

      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-[22px] left-1/2 z-40 max-w-[calc(100%-32px)] -translate-x-1/2 rounded-full bg-accent px-5 py-3 text-center text-[15px] text-background transition duration-300 ${
          toast ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
        }`}
      >
        {toast}
      </div>
    </>
  );
}
