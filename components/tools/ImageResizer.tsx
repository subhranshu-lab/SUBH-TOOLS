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
import ToolLayout from "@/components/layout/ToolLayout";
import {
  createSampleImage,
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
  const [fit, setFit] = useState<ImageFit>("cover");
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
    createSampleImage()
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
  }, []);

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

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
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
      <p className="border border-line bg-surface px-3 py-2 text-sm">
        Your files never leave your device. Images are processed in this browser.
      </p>

      <div>
        <p className="mb-2 font-mono text-xs uppercase tracking-wide text-muted">
          {initialSpec ? "Example exam size" : "Example size presets"}
        </p>
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={selectedPreset?.id === preset.id}
              onClick={() => handlePreset(preset)}
              className={`border border-line bg-surface px-3 py-2 text-left text-sm hover:border-accent focus-visible:outline-accent ${
                selectedPreset?.id === preset.id
                  ? "border-accent text-accent underline decoration-2 underline-offset-4"
                  : ""
              }`}
            >
              {preset.width} × {preset.height} px · {preset.maxKB} KB
              <span className="ml-2 font-mono text-[10px] uppercase text-muted">
                Example
              </span>
            </button>
          ))}
        </div>
        {initialSpec && (
          <p className="mt-2 text-sm text-muted">
            Example file range: {initialSpec.minKB}–{initialSpec.maxKB} KB.
            Confirm the minimum in the official notification.
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block font-mono text-xs uppercase tracking-wide text-muted">
            Width px
          </span>
          <input
            type="number"
            min="1"
            step="1"
            value={width}
            onChange={(event) => setWidth(event.target.value)}
            className="w-full border border-line border-b-2 border-b-ink bg-surface px-3 py-2 text-ink"
          />
        </label>
        <label className="block">
          <span className="mb-1 block font-mono text-xs uppercase tracking-wide text-muted">
            Height px
          </span>
          <input
            type="number"
            min="1"
            step="1"
            value={height}
            onChange={(event) => setHeight(event.target.value)}
            className="w-full border border-line border-b-2 border-b-ink bg-surface px-3 py-2 text-ink"
          />
        </label>
        <label className="col-span-2 block sm:col-span-1">
          <span className="mb-1 block font-mono text-xs uppercase tracking-wide text-muted">
            Max KB
          </span>
          <input
            type="number"
            min="1"
            step="1"
            value={maxKB}
            onChange={(event) => setMaxKB(event.target.value)}
            className="w-full border border-line border-b-2 border-b-ink bg-surface px-3 py-2 text-ink"
          />
        </label>
      </div>

      <fieldset>
        <legend className="mb-2 font-mono text-xs uppercase tracking-wide text-muted">
          Fit
        </legend>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["cover", "Crop to fill"],
              ["stretch", "Stretch"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={fit === value}
              onClick={() => setFit(value)}
              className={`border px-3 py-2 text-sm ${
                fit === value
                  ? "border-accent bg-surface text-accent underline decoration-2 underline-offset-4"
                  : "border-line bg-surface"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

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

      <label
        htmlFor={`${kind}-file`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={handleDrop}
        className={`flex min-h-28 cursor-pointer flex-col justify-center border border-dashed px-4 py-4 focus-within:outline focus-within:outline-2 focus-within:outline-accent ${
          isDraggingFile
            ? "border-accent bg-surface"
            : "border-line bg-surface"
        }`}
      >
        <span className="font-medium">
          {isLoadingFile
            ? "Opening image..."
            : `Choose ${isPhoto ? "a photo" : "a signature"} or drop it here`}
        </span>
        <span className="mt-1 text-sm text-muted">
          JPG, PNG, or WebP. Up to 25 MB.
        </span>
        <input
          id={`${kind}-file`}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onChange={handleFileChange}
          className="sr-only"
        />
      </label>

      {isPhoto && fit === "cover" && image && (
        <div>
          <p className="mb-2 font-mono text-xs uppercase tracking-wide text-muted">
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
            <span className="mb-1 block font-mono text-xs uppercase tracking-wide text-muted">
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

  const resultPanel = (
    <>
      <div className="checkerboard flex h-80 items-center justify-center overflow-hidden border border-line p-4">
        {previewUrl && result ? (
          <Image
            src={previewUrl}
            alt={`${title} preview at ${widthPx} by ${heightPx} pixels`}
            width={result.widthPx}
            height={result.heightPx}
            unoptimized
            className="block h-auto max-h-full w-auto max-w-full object-contain"
          />
        ) : (
          <p className="bg-surface px-3 py-2 text-sm text-muted">
            {image ? "Preparing preview..." : "Preparing sample image..."}
          </p>
        )}
      </div>

      {isSample && (
        <p className="font-mono text-xs uppercase text-muted">
          Sample image. Choose yours.
        </p>
      )}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-line py-4 text-sm">
        <div>
          <dt className="font-mono text-xs uppercase text-muted">Pixel size</dt>
          <dd>{settingsAreValid ? `${widthPx} × ${heightPx} px` : "—"}</dd>
        </div>
        <div>
          <dt className="font-mono text-xs uppercase text-muted">File size</dt>
          <dd>{result ? formatKilobytes(result.blob.size) : "—"}</dd>
        </div>
        <div>
          <dt className="font-mono text-xs uppercase text-muted">
            Quality used
          </dt>
          <dd>{result ? `${Math.round(result.quality * 100)}%` : "—"}</dd>
        </div>
        <div>
          <dt className="font-mono text-xs uppercase text-muted">File limit</dt>
          <dd>{settingsAreValid ? `${maxKBValue} KB` : "—"}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-3">
        {result && (
          <p
            role="status"
            className={`border-[1.5px] px-3 py-1 font-mono text-xs uppercase ${
              result.fits ? "border-ok text-ok" : "border-error text-error"
            }`}
          >
            {result.fits ? `Fits ${maxKBValue} KB` : "Too large"}
          </p>
        )}
        {isProcessing && (
          <p role="status" className="font-mono text-xs text-muted">
            Updating preview...
          </p>
        )}
      </div>

      {result && !result.fits && (
        <p className="text-sm text-error">
          This image is still over the file limit. Lower the pixel size to
          reduce it.
        </p>
      )}

      {!settingsAreValid && (
        <p className="text-sm text-error">
          Enter whole pixel values and a file limit greater than 0 KB.
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={downloadImage}
        disabled={!result?.fits || isProcessing}
        className="border border-accent bg-accent px-4 py-2 font-medium text-background hover:opacity-90 disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-muted"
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
