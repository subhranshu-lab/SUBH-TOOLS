"use client";

import {
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { useEmbedded } from "@/components/layout/EmbeddedContext";
import ToolLayout from "@/components/layout/ToolLayout";
import {
  createSampleImage,
  createSampleSignature,
  drawImageToCanvas,
  loadImage,
  resizeToSpec,
  type ImageCrop,
  type ImageFit,
  type ResizeToSpecResult,
} from "@/lib/image";
import {
  type ImagePreset,
  type ExamSpec,
  EXAMPLE_PHOTO_PRESETS,
  EXAMPLE_SIGNATURE_PRESETS,
} from "@/data/exams";

type ToolKind = "photo" | "signature";
type ExamImageSpec = NonNullable<ExamSpec["photo"]>;

type ImageResizerProps = {
  kind: ToolKind;
  examName?: string;
  initialSpec?: ExamImageSpec;
  seoContent?: ReactNode;
  breadcrumbs?: ReactNode;
};

const cropLimits = { min: -1, max: 1 };
const clampCrop = (value: number) =>
  Math.max(cropLimits.min, Math.min(cropLimits.max, value));

function formatKilobytes(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The image could not be processed. Try another image.";
}

function ImageResizer({
  kind,
  examName,
  initialSpec,
  seoContent,
  breadcrumbs,
}: ImageResizerProps) {
  const isPhoto = kind === "photo";
  const presets: ImagePreset[] = initialSpec
    ? [
        {
          id: `${initialSpec.widthPx}x${initialSpec.heightPx}-${initialSpec.maxKB}kb`,
          width: initialSpec.widthPx,
          height: initialSpec.heightPx,
          maxKB: initialSpec.maxKB,
        },
      ]
    : isPhoto
      ? EXAMPLE_PHOTO_PRESETS
      : EXAMPLE_SIGNATURE_PRESETS;
  const initialPreset = presets[0];
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [isSample, setIsSample] = useState(true);
  const [width, setWidth] = useState(String(initialPreset.width));
  const [height, setHeight] = useState(String(initialPreset.height));
  const [maxKB, setMaxKB] = useState(String(initialPreset.maxKB));
  const [fit, setFit] = useState<ImageFit>(isPhoto ? "stretch" : "cover");
  const [crop, setCrop] = useState<ImageCrop>({ x: 0, y: 0, zoom: 1 });
  const [cleanBackground, setCleanBackground] = useState(false);
  const [result, setResult] = useState<ResizeToSpecResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const cropCanvasRef = useRef<HTMLCanvasElement>(null);
  const dragPositionRef = useRef<{ x: number; y: number } | null>(null);
  const selectedFileRef = useRef(false);
  const loadSequenceRef = useRef(0);
  const embedded = useEmbedded();
  const runSequenceRef = useRef(0);
  const activeRunRef = useRef<number | null>(null);

  const widthPx = Number(width);
  const heightPx = Number(height);
  const maxKBValue = Number(maxKB);
  const settingsAreValid =
    Number.isInteger(widthPx) &&
    widthPx > 0 &&
    Number.isInteger(heightPx) &&
    heightPx > 0 &&
    Number.isFinite(maxKBValue) &&
    maxKBValue > 0;

  useEffect(() => {
    let active = true;
    (kind === "photo" ? createSampleImage() : createSampleSignature())
      .then((sample) => {
        if (active && !selectedFileRef.current) {
          setImage(sample);
          setIsSample(true);
        }
      })
      .catch((sampleError: unknown) => {
        if (active) {
          setError(getErrorMessage(sampleError));
        }
      });

    return () => {
      active = false;
    };
  }, [kind]);

  useEffect(
    () => () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    },
    [previewUrl],
  );

  useEffect(() => {
    if (!image || !settingsAreValid) {
      return;
    }

    const timer = window.setTimeout(async () => {
      const runId = runSequenceRef.current + 1;
      runSequenceRef.current = runId;
      activeRunRef.current = runId;
      setIsProcessing(true);

      try {
        const nextResult = await resizeToSpec({
          image,
          width: widthPx,
          height: heightPx,
          fit,
          background: "#ffffff",
          maxKB: maxKBValue,
          crop,
          cleanupBackground: !isPhoto && cleanBackground,
        });

        if (runSequenceRef.current === runId) {
          const nextPreviewUrl = URL.createObjectURL(nextResult.blob);
          setPreviewUrl(nextPreviewUrl);
          setResult(nextResult);
          setError(null);
        }
      } catch (resizeError: unknown) {
        if (runSequenceRef.current === runId) {
          setError(getErrorMessage(resizeError));
        }
      } finally {
        if (activeRunRef.current === runId) {
          activeRunRef.current = null;
          setIsProcessing(false);
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      runSequenceRef.current += 1;
    };
  }, [
    cleanBackground,
    crop,
    fit,
    heightPx,
    image,
    isPhoto,
    maxKBValue,
    settingsAreValid,
    widthPx,
  ]);

  useEffect(() => {
    const canvas = cropCanvasRef.current;
    if (!canvas || !image || !settingsAreValid) {
      return;
    }

    const scale = Math.min(1, 800 / widthPx, 800 / heightPx);
    canvas.width = Math.max(1, Math.round(widthPx * scale));
    canvas.height = Math.max(1, Math.round(heightPx * scale));

    const context = canvas.getContext("2d");
    if (context) {
      drawImageToCanvas(
        context,
        image,
        canvas.width,
        canvas.height,
        fit,
        "#ffffff",
        crop,
      );
    }
  }, [crop, fit, heightPx, image, settingsAreValid, widthPx]);

  const handleFile = async (file?: File) => {
    if (!file) {
      return;
    }

    const loadId = loadSequenceRef.current + 1;
    loadSequenceRef.current = loadId;
    setError(null);
    setIsLoadingFile(true);

    try {
      const nextImage = await loadImage(file);
      if (loadSequenceRef.current === loadId) {
        selectedFileRef.current = true;
        setImage(nextImage);
        setIsSample(false);
        setCrop({ x: 0, y: 0, zoom: 1 });
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }
        setPreviewUrl(null);
        setResult(null);
      }
    } catch (loadError: unknown) {
      if (loadSequenceRef.current === loadId) {
        setError(getErrorMessage(loadError));
      }
    } finally {
      if (loadSequenceRef.current === loadId) {
        setIsLoadingFile(false);
      }
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    void handleFile(file);
    event.currentTarget.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingFile(false);
    void handleFile(event.dataTransfer.files[0]);
  };

  const handlePreset = (preset: ImagePreset) => {
    setWidth(String(preset.width));
    setHeight(String(preset.height));
    setMaxKB(String(preset.maxKB));
  };

  const onCropPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragPositionRef.current = { x: event.clientX, y: event.clientY };
  };

  const onCropPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const previousPosition = dragPositionRef.current;
    if (!previousPosition) {
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    if (bounds.width > 0 && bounds.height > 0) {
      const deltaX = (event.clientX - previousPosition.x) / bounds.width;
      const deltaY = (event.clientY - previousPosition.y) / bounds.height;
      setCrop((current) => ({
        ...current,
        x: clampCrop(current.x - deltaX * 2),
        y: clampCrop(current.y - deltaY * 2),
      }));
    }
    dragPositionRef.current = { x: event.clientX, y: event.clientY };
  };

  const onCropPointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
    dragPositionRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onCropKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const increments: Record<string, { x: number; y: number }> = {
      ArrowLeft: { x: -0.05, y: 0 },
      ArrowRight: { x: 0.05, y: 0 },
      ArrowUp: { x: 0, y: -0.05 },
      ArrowDown: { x: 0, y: 0.05 },
    };
    const increment = increments[event.key];
    if (!increment) {
      return;
    }
    event.preventDefault();
    setCrop((current) => ({
      ...current,
      x: clampCrop(current.x + increment.x),
      y: clampCrop(current.y + increment.y),
    }));
  };

  const downloadImage = () => {
    if (!result?.fits) {
      return;
    }

    const objectUrl = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${kind}-${result.widthPx}x${result.heightPx}.jpg`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  const selectedPreset = presets.find(
    (preset) =>
      preset.width === widthPx &&
      preset.height === heightPx &&
      preset.maxKB === maxKBValue,
  );
  const title =
    examName && initialSpec
      ? `Resize ${isPhoto ? "Photo" : "Signature"} for ${examName} (${maxKBValue}KB, ${widthPx}x${heightPx})`
      : isPhoto
        ? "Resize photo"
        : "Resize signature";
  const controls = (
    <>
      {!embedded && (
        <p className="rounded-xl border border-line bg-surface px-3 py-2 text-sm">
          Your files never leave your device. Images are processed in this
          browser.
        </p>
      )}

      <label className="flex min-w-0 flex-col gap-[7px] text-[13px] font-medium text-muted">
        <span>
          Load an exam&apos;s sizes (examples)
        </span>
        <select
          value={selectedPreset?.id ?? ""}
          onChange={(event) => {
            const preset = presets.find((item) => item.id === event.target.value);
            if (preset) handlePreset(preset);
          }}
          className="w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
        >
          {!selectedPreset && <option value="">Custom size</option>}
          {presets.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.width} × {preset.height} px · {preset.maxKB} KB (example)
            </option>
          ))}
        </select>
      </label>
      {initialSpec && (
        <p className="-mt-2 text-[14px] text-muted">
          Example file range: {initialSpec.minKB}–{initialSpec.maxKB} KB.
          Confirm the minimum in the official notification.
        </p>
      )}

      <div className="grid grid-cols-3 gap-3">
        <label className="flex min-w-0 flex-col gap-[7px] text-[13px] font-medium text-muted">
          <span>
            Width px
          </span>
          <input
            type="number"
            min="1"
            step="1"
            value={width}
            onChange={(event) => setWidth(event.target.value)}
            className="w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-[7px] text-[13px] font-medium text-muted">
          <span>
            Height px
          </span>
          <input
            type="number"
            min="1"
            step="1"
            value={height}
            onChange={(event) => setHeight(event.target.value)}
            className="w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-[7px] text-[13px] font-medium text-muted">
          <span>
            Max KB
          </span>
          <input
            type="number"
            min="1"
            step="1"
            value={maxKB}
            onChange={(event) => setMaxKB(event.target.value)}
            className="w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
          />
        </label>
      </div>

      <label className="flex min-w-0 flex-col gap-[7px] text-[13px] font-medium text-muted">
        <span>Fit</span>
        <select
          value={fit}
          onChange={(event) => setFit(event.target.value as typeof fit)}
          className="w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
        >
          <option value="cover">Crop to fill, keep proportions</option>
          <option value="stretch">Stretch to exact size</option>
        </select>
      </label>

      {!isPhoto && (
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={cleanBackground}
            onChange={(event) => setCleanBackground(event.target.checked)}
            className="mt-1 accent-accent"
          />
          <span>
            <span className="block font-medium">Clean up background</span>
            <span className="text-muted">
              Makes near-white paper white and darkens the signature.
            </span>
          </span>
        </label>
      )}

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={handleDrop}
        className={`flex flex-wrap items-center justify-between gap-[10px] rounded-2xl border border-dashed px-4 py-[14px] ${
          isDraggingFile ? "border-accent" : "border-line"
        }`}
      >
        <div>
          <b className="font-semibold">
            {isLoadingFile ? "Opening image..." : "Your file"}
          </b>
          <br />
          <small className="text-muted">JPG, PNG or WebP</small>
        </div>
        <label
          htmlFor={`${kind}-file`}
          tabIndex={0}
          className="inline-flex cursor-pointer items-center justify-center rounded-full border border-line px-[26px] py-[14px] text-[16px] font-medium transition hover:-translate-y-0.5"
        >
          Choose image
          <input
            id={`${kind}-file`}
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
      </div>

      {isPhoto && fit === "cover" && image && (
        <div>
          <p className="mb-2 text-[13px] font-medium text-muted">
            Crop. Drag the image or use arrow keys.
          </p>
          <div className="checkerboard flex h-72 items-center justify-center overflow-hidden border border-line p-3">
            <canvas
              ref={cropCanvasRef}
              role="img"
              aria-label="Crop preview. Drag to reposition, or focus and use the arrow keys."
              tabIndex={0}
              onPointerDown={onCropPointerDown}
              onPointerMove={onCropPointerMove}
              onPointerUp={onCropPointerUp}
              onPointerCancel={onCropPointerUp}
              onKeyDown={onCropKeyDown}
              className="block max-h-full max-w-full cursor-move"
              style={{ touchAction: "none" }}
            />
          </div>
          <label className="mt-3 block max-w-sm">
            <span className="mb-1 block text-[13px] font-medium text-muted">
              Zoom
            </span>
            <input
              type="range"
              min="1"
              max="3"
              step="0.05"
              value={crop.zoom}
              onChange={(event) =>
                setCrop((current) => ({
                  ...current,
                  zoom: Number(event.target.value),
                }))
              }
              className="w-full accent-accent"
              aria-label="Zoom crop"
            />
          </label>
        </div>
      )}
    </>
  );

  const fillPercent =
    result && settingsAreValid
      ? Math.min(100, Math.max(2, (result.blob.size / 1024 / maxKBValue) * 100))
      : 2;

  const resultPanel = (
    <>
      <div className="checkerboard flex min-h-[230px] items-center justify-center overflow-hidden p-[22px]">
        {previewUrl && result ? (
          <Image
            src={previewUrl}
            alt={`${title} preview at ${widthPx} by ${heightPx} pixels`}
            width={result.widthPx}
            height={result.heightPx}
            unoptimized
            className="block h-auto max-w-full rounded-[3px] object-contain"
          />
        ) : (
          <p className="px-3 py-2 text-[14px] text-muted">
            {image ? "Preparing preview..." : "Preparing sample image..."}
          </p>
        )}
      </div>

      <div className="mb-[14px] mt-5 flex flex-wrap items-end gap-x-[34px] gap-y-3">
        <div className="flex flex-col">
          <span className="text-[13px] text-muted">File size</span>
          <b className="font-heading text-[36px] font-medium leading-[1.1] tracking-[-0.01em] tabular-nums">
            {result ? formatKilobytes(result.blob.size) : "0 KB"}
          </b>
        </div>
        <div className="flex flex-col">
          <span className="text-[13px] text-muted">Pixels</span>
          <b className="text-[18px] font-semibold">
            {settingsAreValid ? `${widthPx} × ${heightPx}` : "-"}
          </b>
        </div>
        <div className="flex flex-col">
          <span className="text-[13px] text-muted">Quality</span>
          <b className="text-[18px] font-semibold">
            {result ? `${Math.round(result.quality * 100)}%` : "-"}
          </b>
        </div>
        {result && (
          <div className="flex flex-col">
            <span
              role="status"
              className={`inline-block rounded-full px-[13px] py-[5px] text-[13px] font-semibold ${
                result.fits ? "bg-ok-bg text-ok" : "bg-error-bg text-error"
              }`}
            >
              {result.fits ? `Fits ${maxKBValue} KB` : "Too large"}
            </span>
          </div>
        )}
      </div>

      <div className="h-2.5 overflow-hidden rounded-full bg-band">
        <span
          className="block h-full rounded-full transition-[width] duration-500"
          style={{
            width: `${fillPercent}%`,
            backgroundColor:
              result && !result.fits ? "#B9827B" : "var(--sage-ink)",
          }}
        />
      </div>

      {isSample && (
        <p className="mt-[14px] max-w-[58ch] text-[14px] text-muted">
          Showing a sample image. Choose your own file to replace it.
        </p>
      )}
      {isProcessing && (
        <p role="status" className="mt-[14px] text-[13px] text-muted">
          Updating preview...
        </p>
      )}

      {result && !result.fits && (
        <p className="mt-4 text-sm text-error">
          This image is still over the file limit. Lower the pixel size to
          reduce it.
        </p>
      )}

      {!settingsAreValid && (
        <p className="mt-4 text-sm text-error">
          Enter whole pixel values and a file limit greater than 0 KB.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-error">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={downloadImage}
        disabled={!result?.fits || isProcessing}
        className="mt-4 rounded-full border border-accent bg-accent px-6 py-3 font-medium text-background transition hover:-translate-y-px hover:opacity-90 disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-muted"
      >
        Download JPEG
      </button>
    </>
  );

  return (
    <ToolLayout
      title={title}
      intro={
        examName
          ? `Prepare the ${isPhoto ? "photo" : "signature"} for ${examName}. The size values are examples until verified.`
          : isPhoto
            ? "Set the photo size and file limit for your application form."
            : "Set the signature size and file limit for your application form."
      }
      controls={controls}
      result={resultPanel}
      breadcrumbs={breadcrumbs}
      toolSlug={isPhoto ? "photo-resizer" : "signature-resizer"}
      guide={
        <>
          <p className="text-sm text-muted">
            These example sizes are for testing. Always confirm sizes in your
            official exam notification.
          </p>
          {seoContent}
        </>
      }
    />
  );
}

export default ImageResizer;
