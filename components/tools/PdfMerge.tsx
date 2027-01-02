"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import ToolLayout from "@/components/layout/ToolLayout";
import {
  formatFileSize,
  inspectPdf,
  isPdfFile,
  mergePdfs,
  type PdfFileItem,
  type SkippedPdf,
} from "@/lib/pdf";

type PdfError = {
  id: number;
  message: string;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "This PDF could not be read.";
}

export default function PdfMerge() {
  const [files, setFiles] = useState<PdfFileItem[]>([]);
  const [errors, setErrors] = useState<PdfError[]>([]);
  const [skipped, setSkipped] = useState<SkippedPdf[]>([]);
  const [merged, setMerged] = useState<{
    blob: Blob;
    pageCount: number;
  } | null>(null);
  const [isAddingFiles, setIsAddingFiles] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [mergeError, setMergeError] = useState<string | null>(null);
  const nextId = useRef(0);

  const addFiles = async (selectedFiles: FileList | File[]) => {
    const newFiles = Array.from(selectedFiles);
    if (!newFiles.length) {
      return;
    }

    setIsAddingFiles(true);
    setMergeError(null);
    setSkipped([]);
    setErrors([]);

    for (const file of newFiles) {
      const id = nextId.current + 1;
      nextId.current = id;

      if (!isPdfFile(file)) {
        setErrors((current) => [
          ...current,
          {
            id,
            message: `${file.name}: Choose a PDF file. It was not added.`,
          },
        ]);
        continue;
      }

      try {
        const { pageCount } = await inspectPdf(file);
        setFiles((current) => [...current, { id: String(id), file, pageCount }]);
        setMerged(null);
      } catch (error: unknown) {
        setErrors((current) => [
          ...current,
          {
            id,
            message: `${file.name}: ${errorMessage(error)} It was skipped.`,
          },
        ]);
      }
    }

    setIsAddingFiles(false);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    void addFiles(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isAddingFiles || isMerging) {
      return;
    }
    void addFiles(event.dataTransfer.files);
  };

  const moveFile = (index: number, direction: -1 | 1) => {
    setFiles((current) => {
      const destination = index + direction;
      if (destination < 0 || destination >= current.length) {
        return current;
      }

      const reordered = [...current];
      [reordered[index], reordered[destination]] = [
        reordered[destination],
        reordered[index],
      ];
      return reordered;
    });
    setMerged(null);
    setSkipped([]);
    setMergeError(null);
  };

  const removeFile = (id: string) => {
    setFiles((current) => current.filter((item) => item.id !== id));
    setMerged(null);
    setSkipped([]);
    setMergeError(null);
  };

  const mergeFiles = async () => {
    setIsMerging(true);
    setMergeError(null);
    setSkipped([]);
    setErrors([]);

    try {
      const result = await mergePdfs(files);
      setMerged({ blob: result.blob, pageCount: result.pageCount });
      setSkipped(result.skipped);
    } catch (error: unknown) {
      setMergeError(errorMessage(error));
    } finally {
      setIsMerging(false);
    }
  };

  const downloadMerged = () => {
    if (!merged) {
      return;
    }

    const url = URL.createObjectURL(merged.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "merged.pdf";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const controls = (
    <>
      <p className="w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink text-sm">
        Your files never leave your device. PDFs are processed in this browser.
      </p>

      <label
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex min-h-28 cursor-pointer flex-col justify-center rounded-[20px] border border-dashed px-4 py-4 focus-within:outline focus-within:outline-2 focus-within:outline-accent ${
          isDragging ? "border-accent bg-surface" : "border-line bg-surface"
        }`}
      >
        <span className="font-medium">
          {isAddingFiles ? "Reading PDFs..." : "Choose PDFs or drop them here"}
        </span>
        <span className="mt-1 text-sm text-muted">
          Select more than one file to merge them.
        </span>
        <input
          type="file"
          accept="application/pdf,.pdf"
          multiple
          onChange={handleFileChange}
          disabled={isAddingFiles || isMerging}
          className="sr-only"
        />
      </label>

      {files.length > 0 && (
        <ol className="divide-y divide-line border-y border-line">
          {files.map((item, index) => (
            <li
              key={item.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3"
            >
              <div className="min-w-0">
                <p className="break-all font-medium">{item.file.name}</p>
                <p className="mt-1 text-[13px] text-muted">
                  {item.pageCount} {item.pageCount === 1 ? "page" : "pages"} ·{" "}
                  {formatFileSize(item.file.size)}
                </p>
              </div>
              <div className="flex items-start gap-1">
                <button
                  type="button"
                  aria-label={`Move ${item.file.name} up`}
                  onClick={() => moveFile(index, -1)}
                  disabled={index === 0 || isMerging}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-sm disabled:opacity-40"
                >
                  Up
                </button>
                <button
                  type="button"
                  aria-label={`Move ${item.file.name} down`}
                  onClick={() => moveFile(index, 1)}
                  disabled={index === files.length - 1 || isMerging}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-sm disabled:opacity-40"
                >
                  Down
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${item.file.name}`}
                  onClick={() => removeFile(item.id)}
                  disabled={isMerging}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-sm text-error disabled:opacity-40"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {errors.map(({ id, message }) => (
        <p key={id} role="alert" className="text-sm text-error">
          {message}
        </p>
      ))}

      <button
        type="button"
        onClick={() => void mergeFiles()}
        disabled={!files.length || isMerging || isAddingFiles}
        className="rounded-full border border-accent bg-accent px-6 py-3 font-medium text-background transition hover:-translate-y-px hover:opacity-90 disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-muted"
      >
        {isMerging ? "Merging..." : "Merge PDFs"}
      </button>
    </>
  );

  const result = (
    <>
      <div className="min-h-40 rounded-2xl border border-line bg-surface p-4">
        {merged ? (
          <>
            <h2 className="font-heading tracking-tight text-xl font-medium">Merged PDF</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div>
                <dt className="text-[13px] font-medium text-muted">
                  Pages
                </dt>
                <dd>{merged.pageCount}</dd>
              </div>
              <div>
                <dt className="text-[13px] font-medium text-muted">
                  File size
                </dt>
                <dd>{formatFileSize(merged.blob.size)}</dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="text-sm text-muted">
            Add PDFs to see the merge result here.
          </p>
        )}
      </div>

      {mergeError && (
        <p role="alert" className="text-sm text-error">
          {mergeError}
        </p>
      )}
      {skipped.map((item) => (
        <p key={item.name} role="alert" className="text-sm text-warn">
          {item.name}: {item.message} It was skipped.
        </p>
      ))}

      {merged && (
        <button
          type="button"
          onClick={downloadMerged}
          className="rounded-full border border-accent bg-accent px-6 py-3 font-medium text-background transition hover:-translate-y-px hover:opacity-90"
        >
          Download merged.pdf
        </button>
      )}
    </>
  );

  return (
    <ToolLayout
      title="Merge PDF files"
      intro="Add PDFs, set their order, and combine them into one file."
      sectionLabel="PDF tools"
      controls={controls}
      result={result}
      guide={
        <p className="text-sm text-muted">
          The pages are copied into a new PDF in the order shown above.
        </p>
      }
    />
  );
}
