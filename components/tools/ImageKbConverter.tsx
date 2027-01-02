"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import ToolLayout from "@/components/layout/ToolLayout";
import { canvasToBlob, loadImage } from "@/lib/image";

const outputFormats = [
  { mimeType: "image/jpeg", label: "JPG", extension: "jpg" },
  { mimeType: "image/png", label: "PNG", extension: "png" },
  { mimeType: "image/webp", label: "WebP", extension: "webp" },
] as const;

type ConvertedImage = {
  blob: Blob;
  fileName: string;
  width: number;
  height: number;
  previewUrl: string;
};

function formatFileSize(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The image could not be converted.";
}

export default function ImageKbConverter() {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState("");
  const [format, setFormat] =
    useState<(typeof outputFormats)[number]["mimeType"]>("image/jpeg");
  const [quality, setQuality] = useState(85);
  const [result, setResult] = useState<ConvertedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const loadSequenceRef = useRef(0);

  useEffect(
    () => () => {
      if (result) {
        URL.revokeObjectURL(result.previewUrl);
      }
    },
    [result],
  );

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) {
      return;
    }

    const loadId = loadSequenceRef.current + 1;
    loadSequenceRef.current = loadId;
    setImage(null);
    setResult(null);
    setError(null);
    setIsLoading(true);
    try {
      const nextImage = await loadImage(file);
      if (loadSequenceRef.current === loadId) {
        setImage(nextImage);
        setFileName(file.name);
      }
    } catch (loadError: unknown) {
      if (loadSequenceRef.current === loadId) {
        setError(errorMessage(loadError));
      }
    } finally {
      if (loadSequenceRef.current === loadId) {
        setIsLoading(false);
      }
    }
  };

  const convertImage = async () => {
    if (!image) {
      return;
    }
    setIsConverting(true);
    setError(null);
    setResult(null);

    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    try {
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Your browser could not prepare the image.");
      }
      if (format === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.drawImage(image, 0, 0);

      const blob = await canvasToBlob(
        canvas,
        format,
        format === "image/png" ? undefined : quality / 100,
      );
      if (blob.type !== format) {
        throw new Error(
          "This browser cannot save that image format. Try JPG or PNG.",
        );
      }
      const selectedFormat = outputFormats.find(
        (item) => item.mimeType === format,
      );
      if (!selectedFormat) {
        throw new Error("Choose an image format.");
      }
      setResult({
        blob,
        fileName: `${fileName.replace(/\.[^.]+$/, "")}.${selectedFormat.extension}`,
        width: canvas.width,
        height: canvas.height,
        previewUrl: URL.createObjectURL(blob),
      });
    } catch (conversionError: unknown) {
      setError(errorMessage(conversionError));
    } finally {
      canvas.width = 0;
      canvas.height = 0;
      setIsConverting(false);
    }
  };

  const downloadImage = () => {
    if (!result) {
      return;
    }
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = result.fileName;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const controls = (
    <>
      <p className="w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink text-sm">
        Your files never leave your device. Images are converted in this browser.
      </p>
      <label className="flex min-h-24 max-w-xl cursor-pointer flex-col justify-center rounded-[20px] border border-dashed border-line bg-surface px-4 py-4 focus-within:outline focus-within:outline-2 focus-within:outline-accent">
        <span className="font-medium">
          {isLoading ? "Opening image..." : "Choose an image"}
        </span>
        <span className="mt-1 text-sm text-muted">
          JPG, PNG, or WebP up to 25 MB.
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onChange={(event) => void handleFile(event)}
          disabled={isLoading || isConverting}
          className="sr-only"
        />
      </label>

      {image && (
        <p className="break-all text-[13px] text-muted">{fileName}</p>
      )}

      <label className="block max-w-sm">
        <span className="mb-1 block text-[13px] font-medium text-muted">
          Convert to
        </span>
        <select
          value={format}
          onChange={(event) => {
            setFormat(event.target.value as typeof format);
            setResult(null);
          }}
          disabled={isConverting}
          className="w-full w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
        >
          {outputFormats.map((item) => (
            <option key={item.mimeType} value={item.mimeType}>
              {item.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block max-w-sm">
        <span className="mb-1 flex justify-between gap-3 text-[13px] font-medium text-muted">
          <span>Quality</span>
          <span>{quality}%</span>
        </span>
        <input
          type="range"
          min="10"
          max="100"
          step="1"
          value={quality}
          onChange={(event) => {
            setQuality(Number(event.target.value));
            setResult(null);
          }}
          disabled={format === "image/png" || isConverting}
          className="w-full accent-accent disabled:opacity-50"
        />
        <span className="mt-1 block text-sm text-muted">
          {format === "image/png"
            ? "PNG does not use a quality setting."
            : "Lower quality usually makes a smaller JPG or WebP."}
        </span>
      </label>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={() => void convertImage()}
        disabled={!image || isLoading || isConverting}
        className="rounded-full border border-accent bg-accent px-6 py-3 font-medium text-background transition hover:-translate-y-px hover:opacity-90 disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-muted"
      >
        {isConverting
          ? "Converting..."
          : `Convert to ${outputFormats.find((item) => item.mimeType === format)?.label}`}
      </button>
    </>
  );

  const resultPanel = (
    <div className="min-h-40 rounded-2xl border border-line bg-surface p-4">
      {result ? (
        <>
          <h2 className="font-heading tracking-tight text-xl font-medium">Converted image</h2>
          <Image
            src={result.previewUrl}
            alt={`Converted ${result.fileName}`}
            width={result.width}
            height={result.height}
            unoptimized
            style={{ width: "auto", height: "auto" }}
            className="mt-3 max-h-80 max-w-full object-contain"
          />
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-[13px] font-medium text-muted">
                File size
              </dt>
              <dd>{formatFileSize(result.blob.size)}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-muted">
                Pixel size
              </dt>
              <dd>
                {result.width} × {result.height} px
              </dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={downloadImage}
            className="mt-4 rounded-full border border-accent bg-accent px-6 py-3 font-medium text-background transition hover:-translate-y-px hover:opacity-90"
          >
            Download {result.fileName}
          </button>
        </>
      ) : (
        <p className="text-sm text-muted">
          Choose an image and convert it to see the result.
        </p>
      )}
    </div>
  );

  return (
    <ToolLayout
      title="Image KB converter"
      intro="Convert an image to JPG, PNG, or WebP and adjust its quality."
      sectionLabel="Image tools"
      controls={controls}
      result={resultPanel}
    />
  );
}
