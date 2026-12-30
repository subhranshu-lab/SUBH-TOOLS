export type PdfFileItem = {
  id: string;
  file: File;
  pageCount: number;
};

export type SkippedPdf = {
  name: string;
  message: string;
};

export type MergePdfsResult = {
  blob: Blob;
  pageCount: number;
  skipped: SkippedPdf[];
};

export type PdfCompressionProgress = {
  page: number;
  pageCount: number;
  pass: number;
  passCount: number;
};

export type CompressPdfOptions = {
  targetKB: number;
  qualityFloor: number;
  onProgress?: (progress: PdfCompressionProgress) => void;
};

export type CompressPdfResult = {
  blob: Blob;
  pageCount: number;
  quality: number;
  scale: number;
  fits: boolean;
};

export const PDF_COMPRESS_MAX_BYTES = 30 * 1024 * 1024;
export const PDF_COMPRESS_MAX_PAGES = 50;
const MAX_CANVAS_PIXELS = 4_000_000;

export function isPdfFile(file: File): boolean {
  return (
    file.type.toLowerCase() === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getPdfErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (message.includes("encrypt") || message.includes("password")) {
    return "This PDF is password protected.";
  }
  return "This PDF is invalid or damaged.";
}

function toPdfBlob(bytes: Uint8Array): Blob {
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  return new Blob([buffer], { type: "application/pdf" });
}

export async function inspectPdf(file: File): Promise<{ pageCount: number }> {
  const { PDFDocument } = await import("pdf-lib");
  let pdf: Awaited<ReturnType<typeof PDFDocument.load>>;

  try {
    pdf = await PDFDocument.load(await file.arrayBuffer(), {
      ignoreEncryption: false,
      updateMetadata: false,
    });
  } catch (error: unknown) {
    throw new Error(getPdfErrorMessage(error));
  }

  const pageCount = pdf.getPageCount();
  if (!pageCount) {
    throw new Error("This PDF has no pages.");
  }
  return { pageCount };
}

export async function mergePdfs(
  files: PdfFileItem[],
): Promise<MergePdfsResult> {
  const { PDFDocument } = await import("pdf-lib");
  const mergedPdf = await PDFDocument.create();
  const skipped: SkippedPdf[] = [];

  for (const item of files) {
    try {
      const sourcePdf = await PDFDocument.load(await item.file.arrayBuffer(), {
        ignoreEncryption: false,
        updateMetadata: false,
      });
      const pages = await mergedPdf.copyPages(
        sourcePdf,
        sourcePdf.getPageIndices(),
      );
      pages.forEach((page) => mergedPdf.addPage(page));
    } catch (error: unknown) {
      skipped.push({ name: item.file.name, message: getPdfErrorMessage(error) });
    }
  }

  const pageCount = mergedPdf.getPageCount();
  if (!pageCount) {
    throw new Error(
      skipped.length
        ? "No usable PDF pages were found. Check the file messages."
        : "Add at least one valid PDF before merging.",
    );
  }

  const bytes = await mergedPdf.save();
  return {
    blob: toPdfBlob(bytes),
    pageCount,
    skipped,
  };
}

function canvasToJpeg(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        reject(new Error("A PDF page could not be converted to an image."));
      },
      "image/jpeg",
      quality,
    );
  });
}

export async function compressPdf(
  file: File,
  { targetKB, qualityFloor, onProgress }: CompressPdfOptions,
): Promise<CompressPdfResult> {
  if (file.size > PDF_COMPRESS_MAX_BYTES) {
    throw new Error("This PDF is over 30 MB. Choose a smaller file.");
  }
  if (!Number.isFinite(targetKB) || targetKB <= 0) {
    throw new Error("Enter a target size greater than 0 KB.");
  }
  if (
    !Number.isFinite(qualityFloor) ||
    qualityFloor < 0.3 ||
    qualityFloor > 0.9
  ) {
    throw new Error("Choose a quality floor between 30% and 90%.");
  }

  const [{ PDFDocument }, pdfjs] = await Promise.all([
    import("pdf-lib"),
    import("pdfjs-dist/legacy/build/pdf.mjs"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();

  const loadingTask = pdfjs.getDocument({
    data: await file.arrayBuffer(),
  });
  let sourcePdf: Awaited<typeof loadingTask.promise> | null = null;

  try {
    sourcePdf = await loadingTask.promise;
    if (sourcePdf.numPages > PDF_COMPRESS_MAX_PAGES) {
      throw new Error("This PDF has over 50 pages. Choose a shorter PDF.");
    }

    const pageCount = sourcePdf.numPages;
    const targetBytes = targetKB * 1024;
    const estimatedScale = Math.max(
      0.45,
      Math.min(1.5, Math.sqrt(targetBytes / Math.max(file.size, 1)) * 3),
    );
    const candidates = [
      { scale: estimatedScale, quality: 0.88 },
      {
        scale: Math.max(0.4, estimatedScale * 0.75),
        quality: Math.max(qualityFloor, 0.68),
      },
      {
        scale: Math.max(0.35, estimatedScale * 0.55),
        quality: qualityFloor,
      },
    ];
    let bestResult: CompressPdfResult | null = null;

    for (let passIndex = 0; passIndex < candidates.length; passIndex += 1) {
      const candidate = candidates[passIndex];
      const quality = Math.max(qualityFloor, candidate.quality);
      const outputPdf = await PDFDocument.create();
      let actualScale = candidate.scale;

      onProgress?.({
        page: 0,
        pageCount,
        pass: passIndex + 1,
        passCount: candidates.length,
      });

      for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
        const page = await sourcePdf.getPage(pageNumber);
        const originalViewport = page.getViewport({ scale: candidate.scale });
        const pixelScale = Math.min(
          1,
          Math.sqrt(
            MAX_CANVAS_PIXELS /
              (originalViewport.width * originalViewport.height),
          ),
        );
        const viewport = page.getViewport({
          scale: candidate.scale * pixelScale,
        });
        actualScale = Math.min(actualScale, candidate.scale * pixelScale);
        const canvas = document.createElement("canvas");

        try {
          canvas.width = Math.max(1, Math.ceil(viewport.width));
          canvas.height = Math.max(1, Math.ceil(viewport.height));
          const context = canvas.getContext("2d");
          if (!context) {
            throw new Error("Your browser could not prepare a PDF page.");
          }

          await page.render({ canvas, canvasContext: context, viewport }).promise;
          const jpeg = await canvasToJpeg(canvas, quality);
          const jpg = await outputPdf.embedJpg(await jpeg.arrayBuffer());
          const outputPage = outputPdf.addPage([
            viewport.width,
            viewport.height,
          ]);
          outputPage.drawImage(jpg, {
            x: 0,
            y: 0,
            width: viewport.width,
            height: viewport.height,
          });
        } finally {
          canvas.width = 0;
          canvas.height = 0;
          page.cleanup();
        }

        onProgress?.({
          page: pageNumber,
          pageCount,
          pass: passIndex + 1,
          passCount: candidates.length,
        });
      }

      const bytes = await outputPdf.save();
      const blob = toPdfBlob(bytes);
      bestResult = {
        blob,
        pageCount,
        quality,
        scale: actualScale,
        fits: blob.size <= targetBytes,
      };

      if (bestResult.fits) {
        break;
      }
    }

    if (!bestResult) {
      throw new Error("The PDF could not be compressed.");
    }
    return bestResult;
  } finally {
    if (sourcePdf) {
      sourcePdf.cleanup();
    }
    await loadingTask.destroy();
  }
}
