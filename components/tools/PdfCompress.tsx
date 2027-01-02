"use client";

import { useState, type ChangeEvent, type ReactNode } from "react";
import ToolLayout from "@/components/layout/ToolLayout";
import {
  compressPdf,
  formatFileSize,
  inspectPdf,
  isPdfFile,
  PDF_COMPRESS_MAX_BYTES,
  PDF_COMPRESS_MAX_PAGES,
  type CompressPdfResult,
  type PdfCompressionProgress,
} from "@/lib/pdf";

const targetPresets = [100, 200, 500];
const qualityFloors = [
  { value: 0.3, label: "30%" },
  { value: 0.4, label: "40%" },
  { value: 0.5, label: "50%" },
  { value: 0.6, label: "60%" },
];

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "This PDF could not be compressed.";
}

type PdfCompressProps = {
  examName?: string;
  initialTargetKB?: number;
  seoContent?: ReactNode;
  breadcrumbs?: ReactNode;
};

export default function PdfCompress({
  examName,
  initialTargetKB = 200,
  seoContent,
  breadcrumbs,
}: PdfCompressProps) {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [targetKB, setTargetKB] = useState(String(initialTargetKB));
  const [qualityFloor, setQualityFloor] = useState(0.4);
  const [result, setResult] = useState<CompressPdfResult | null>(null);
  const [progress, setProgress] = useState<PdfCompressionProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);

  const isOverSizeLimit = Boolean(
    file && file.size > PDF_COMPRESS_MAX_BYTES,
  );
  const isOverPageLimit = Boolean(
    pageCount && pageCount > PDF_COMPRESS_MAX_PAGES,
  );
  const targetValue = Number(targetKB);
  const targetIsValid = Number.isFinite(targetValue) && targetValue > 0;
  const hasHardLimit = isOverSizeLimit || isOverPageLimit;

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.currentTarget.files?.[0] ?? null;
    event.currentTarget.value = "";
    if (!selectedFile) {
      return;
    }

    setFile(null);
    setPageCount(null);
    setResult(null);
    setProgress(null);
    setError(null);

    if (!isPdfFile(selectedFile)) {
      setError(`${selectedFile.name}: Choose a PDF file.`);
      return;
    }

    setFile(selectedFile);
    if (selectedFile.size > PDF_COMPRESS_MAX_BYTES) {
      return;
    }

    setIsReadingFile(true);
    try {
      const info = await inspectPdf(selectedFile);
      setPageCount(info.pageCount);
    } catch (fileError: unknown) {
      setError(`${selectedFile.name}: ${errorMessage(fileError)}`);
      setFile(null);
    } finally {
      setIsReadingFile(false);
    }
  };

  const runCompression = async () => {
    if (!file || !targetIsValid || hasHardLimit) {
      return;
    }

    setIsCompressing(true);
    setResult(null);
    setError(null);
    setProgress(null);

    try {
      const nextResult = await compressPdf(file, {
        targetKB: targetValue,
        qualityFloor,
        onProgress: setProgress,
      });
      setResult(nextResult);
    } catch (compressionError: unknown) {
      setError(errorMessage(compressionError));
    } finally {
      setIsCompressing(false);
    }
  };

  const downloadCompressed = () => {
    if (!result) {
      return;
    }
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "compressed.pdf";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const controls = (
    <>
      <p className="w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink text-sm">
        Your files never leave your device. PDFs are processed in this browser.
      </p>

      <label className="flex min-h-24 cursor-pointer flex-col justify-center rounded-[20px] border border-dashed border-line bg-surface px-4 py-4 focus-within:outline focus-within:outline-2 focus-within:outline-accent">
        <span className="font-medium">
          {isReadingFile ? "Reading PDF..." : "Choose a PDF"}
        </span>
        <span className="mt-1 text-sm text-muted">
          PDFs over 30 MB or 50 pages cannot be compressed.
        </span>
        <input
          type="file"
          accept="application/pdf,.pdf"
          onChange={(event) => void handleFileChange(event)}
          disabled={isReadingFile || isCompressing}
          className="sr-only"
        />
      </label>

      {file && (
        <div className="border-y border-line py-3">
          <p className="break-all font-medium">{file.name}</p>
          <p className="mt-1 text-[13px] text-muted">
            {formatFileSize(file.size)}
            {pageCount !== null && ` · ${pageCount} pages`}
          </p>
        </div>
      )}

      {isOverSizeLimit && (
        <p role="alert" className="rounded-xl border border-error bg-error-bg p-3 text-sm text-error">
          This PDF is over 30 MB. Choose a smaller file.
        </p>
      )}
      {isOverPageLimit && (
        <p role="alert" className="rounded-xl border border-error bg-error-bg p-3 text-sm text-error">
          This PDF has over 50 pages. Choose a shorter PDF.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
      {!targetIsValid && (
        <p role="alert" className="text-sm text-error">
          Enter a target size greater than 0 KB.
        </p>
      )}

      <div>
        <p className="mb-2 text-[13px] font-medium text-muted">
          Target size
        </p>
        <div className="mb-3 flex flex-wrap gap-2">
          {targetPresets.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={targetValue === preset}
              onClick={() => setTargetKB(String(preset))}
              disabled={isCompressing}
              className={`border px-3 py-2 text-sm disabled:opacity-50 ${
                targetValue === preset
                  ? "border-accent bg-surface text-accent underline decoration-2 underline-offset-4"
                  : "border-line bg-surface"
              }`}
            >
              {preset} KB
            </button>
          ))}
        </div>
        <label className="block max-w-xs">
          <span className="mb-1 block text-[13px] font-medium text-muted">
            Target KB
          </span>
          <input
            type="number"
            min="1"
            step="1"
            value={targetKB}
            onChange={(event) => setTargetKB(event.target.value)}
            disabled={isCompressing}
            className="w-full w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink disabled:opacity-50"
          />
        </label>
      </div>

      <label className="block max-w-xs">
        <span className="mb-1 block text-[13px] font-medium text-muted">
          Minimum JPEG quality
        </span>
        <select
          value={qualityFloor}
          onChange={(event) => setQualityFloor(Number(event.target.value))}
          disabled={isCompressing}
          className="w-full w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink disabled:opacity-50"
        >
          {qualityFloors.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <span className="mt-1 block text-sm text-muted">
          A lower floor can make pages less clear.
        </span>
      </label>

      <p className="text-sm text-muted">
        Compression turns pages into images, so text can no longer be selected.
      </p>

      <button
        type="button"
        onClick={() => void runCompression()}
        disabled={
          !file ||
          pageCount === null ||
          !targetIsValid ||
          hasHardLimit ||
          isReadingFile ||
          isCompressing
        }
        className="rounded-full border border-accent bg-accent px-6 py-3 font-medium text-background transition hover:-translate-y-px hover:opacity-90 disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-muted"
      >
        {isCompressing ? "Compressing..." : "Compress PDF"}
      </button>
    </>
  );

  const resultPanel = (
    <>
      <div className="min-h-40 rounded-2xl border border-line bg-surface p-4">
        {result ? (
          <>
            <h2 className="font-heading tracking-tight text-xl font-medium">
              Compressed PDF
            </h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div>
                <dt className="text-[13px] font-medium text-muted">
                  File size
                </dt>
                <dd>{formatFileSize(result.blob.size)}</dd>
              </div>
              <div>
                <dt className="text-[13px] font-medium text-muted">
                  Pages
                </dt>
                <dd>{result.pageCount}</dd>
              </div>
              <div>
                <dt className="text-[13px] font-medium text-muted">
                  Render quality
                </dt>
                <dd>
                  {Math.round(result.quality * 100)}% ·{" "}
                  {result.scale.toFixed(2)}× scale
                </dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="text-sm text-muted">
            The compressed file details will appear here.
          </p>
        )}
      </div>

      {isCompressing && progress && (
        <div>
          <p className="mb-2 text-[13px] text-muted">
            Pass {progress.pass} of {progress.passCount} · Page {progress.page}{" "}
            of {progress.pageCount}
          </p>
          <progress
            className="h-2 w-full accent-accent"
            max={progress.pageCount}
            value={progress.page}
            aria-label={`Compression pass ${progress.pass} progress`}
          />
        </div>
      )}

      {result && (
        <>
          <p
            role="status"
            className={`w-fit rounded-full px-3 py-1 text-[13px] font-semibold ${
              result.fits ? "bg-ok-bg text-ok" : "bg-error-bg text-error"
            }`}
          >
            {result.fits ? `Fits ${targetValue} KB` : "Too large"}
          </p>
          {!result.fits && (
            <p className="text-sm text-error">
              This PDF is still over the target. Try a higher target or a lower
              quality floor.
            </p>
          )}
          <button
            type="button"
            onClick={downloadCompressed}
            className="rounded-full border border-accent bg-accent px-6 py-3 font-medium text-background transition hover:-translate-y-px hover:opacity-90"
          >
            Download compressed.pdf
          </button>
        </>
      )}
    </>
  );

  return (
    <ToolLayout
      title={
        examName
          ? `Compress PDF for ${examName} (${targetValue}KB example limit)`
          : "Compress PDF"
      }
      intro={
        examName
          ? `Reduce a PDF for ${examName}. The target size is an example until verified.`
          : "Reduce a PDF file size for an online application form."
      }
      sectionLabel="PDF tools"
      controls={controls}
      result={resultPanel}
      breadcrumbs={breadcrumbs}
      toolSlug="pdf-compress"
      guide={
        <>
          <p className="text-sm text-muted">
            The tool processes one page at a time and clears each page canvas
            after rendering.
          </p>
          {seoContent}
        </>
      }
    />
  );
}
