"use client";

import { useState, type ChangeEvent } from "react";
import ToolLayout from "@/components/layout/ToolLayout";
import { canvasToBlob, loadImage } from "@/lib/image";

const A4_WIDTH_POINTS = 595.28;
const A4_HEIGHT_POINTS = 841.89;
const PAGE_MARGIN_POINTS = 24;
const MAX_IMAGE_WIDTH = 2480;
const MAX_IMAGE_HEIGHT = 3508;

function isImageFile(file: File): boolean {
  return (
    ["image/jpeg", "image/png", "image/webp"].includes(file.type.toLowerCase()) ||
    /\.(jpe?g|png|webp)$/i.test(file.name)
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The images could not be added to a PDF.";
}

export default function ImageToPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; pages: number } | null>(
    null,
  );

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    const valid = selected.filter(isImageFile);
    const invalid = selected.filter((file) => !isImageFile(file));
    setFiles((current) => [...current, ...valid]);
    setResult(null);
    setProgress(0);
    setError(
      invalid.length
        ? `${invalid.map((file) => file.name).join(", ")}: Choose JPG, PNG, or WebP images.`
        : null,
    );
  };

  const createPdf = async () => {
    if (!files.length) {
      return;
    }
    setIsConverting(true);
    setError(null);
    setResult(null);
    setProgress(0);

    try {
      const { PDFDocument } = await import("pdf-lib");
      const pdf = await PDFDocument.create();

      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        let canvas: HTMLCanvasElement | null = null;
        try {
          const image = await loadImage(file);
          const scale = Math.min(
            1,
            MAX_IMAGE_WIDTH / image.naturalWidth,
            MAX_IMAGE_HEIGHT / image.naturalHeight,
          );
          const width = Math.max(1, Math.round(image.naturalWidth * scale));
          const height = Math.max(1, Math.round(image.naturalHeight * scale));
          canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const context = canvas.getContext("2d");
          if (!context) {
            throw new Error("Your browser could not prepare an image.");
          }
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, width, height);
          context.drawImage(image, 0, 0, width, height);
          const jpeg = await canvasToBlob(canvas, "image/jpeg", 0.92);
          const embeddedImage = await pdf.embedJpg(await jpeg.arrayBuffer());
          const fitScale = Math.min(
            (A4_WIDTH_POINTS - 2 * PAGE_MARGIN_POINTS) / embeddedImage.width,
            (A4_HEIGHT_POINTS - 2 * PAGE_MARGIN_POINTS) / embeddedImage.height,
          );
          const drawnWidth = embeddedImage.width * fitScale;
          const drawnHeight = embeddedImage.height * fitScale;
          const page = pdf.addPage([A4_WIDTH_POINTS, A4_HEIGHT_POINTS]);
          page.drawImage(embeddedImage, {
            x: (A4_WIDTH_POINTS - drawnWidth) / 2,
            y: (A4_HEIGHT_POINTS - drawnHeight) / 2,
            width: drawnWidth,
            height: drawnHeight,
          });
        } catch (imageError: unknown) {
          throw new Error(`${file.name}: ${errorMessage(imageError)}`);
        } finally {
          if (canvas) {
            canvas.width = 0;
            canvas.height = 0;
          }
        }
        setProgress(index + 1);
      }

      const bytes = await pdf.save();
      const output = new Uint8Array(bytes.byteLength);
      output.set(bytes);
      setResult({
        blob: new Blob([output.buffer], { type: "application/pdf" }),
        pages: files.length,
      });
    } catch (conversionError: unknown) {
      setError(errorMessage(conversionError));
    } finally {
      setIsConverting(false);
    }
  };

  const downloadPdf = () => {
    if (!result) {
      return;
    }
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "images.pdf";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const controls = (
    <>
      <p className="rounded-xl border border-line bg-surface px-3 py-2 text-sm">
        Your files never leave your device. Images are converted in this browser.
      </p>
      <label className="flex min-h-24 max-w-xl cursor-pointer flex-col justify-center rounded-[20px] border border-dashed border-line bg-surface px-4 py-4 focus-within:outline focus-within:outline-2 focus-within:outline-accent">
        <span className="font-medium">Choose one or more images</span>
        <span className="mt-1 text-sm text-muted">
          Each image is fitted on its own A4 page.
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          multiple
          onChange={handleFiles}
          disabled={isConverting}
          className="sr-only"
        />
      </label>

      {files.length > 0 && (
        <ul className="divide-y divide-line border-y border-line">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.lastModified}-${index}`}
              className="flex items-start justify-between gap-3 py-2"
            >
              <span className="break-all text-sm">{file.name}</span>
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => {
                  setFiles((current) =>
                    current.filter((_, fileIndex) => fileIndex !== index),
                  );
                  setResult(null);
                }}
                disabled={isConverting}
                className="shrink-0 rounded-full border border-line bg-surface px-3 py-1 text-sm text-error disabled:opacity-50"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="text-sm text-muted">
        The images are placed in selection order, one per A4 page, fitted
        without cropping.
      </p>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={() => void createPdf()}
        disabled={!files.length || isConverting}
        className="rounded-full border border-accent bg-accent px-6 py-3 font-medium text-background transition hover:-translate-y-px hover:opacity-90 disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-muted"
      >
        {isConverting ? "Creating PDF..." : "Create A4 PDF"}
      </button>

      {isConverting && (
        <progress
          className="h-2 w-full accent-accent"
          max={files.length}
          value={progress}
          aria-label="PDF creation progress"
        />
      )}
    </>
  );

  const resultPanel = (
    <div className="min-h-40 rounded-2xl border border-line bg-surface p-4">
      {result ? (
        <>
          <h2 className="font-heading tracking-tight text-xl font-medium">A4 PDF ready</h2>
          <p className="mt-2 text-sm">
            {result.pages} {result.pages === 1 ? "page" : "pages"} ·{" "}
            {(result.blob.size / 1024).toFixed(1)} KB
          </p>
          <button
            type="button"
            onClick={downloadPdf}
            className="mt-4 rounded-full border border-accent bg-accent px-6 py-3 font-medium text-background transition hover:-translate-y-px hover:opacity-90"
          >
            Download images.pdf
          </button>
        </>
      ) : (
        <p className="text-sm text-muted">
          Add images to create an A4 PDF with one image per page.
        </p>
      )}
    </div>
  );

  return (
    <ToolLayout
      title="Image to PDF"
      intro="Put one or more images into an A4 PDF, one image per page."
      sectionLabel="PDF tools"
      controls={controls}
      result={resultPanel}
    />
  );
}
