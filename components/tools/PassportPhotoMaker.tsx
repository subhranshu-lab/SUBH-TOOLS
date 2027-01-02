"use client";

import {
  type ChangeEvent,
  type DragEvent,
  type PointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import ToolLayout from "@/components/layout/ToolLayout";
import {
  createSampleImage,
  drawImageToCanvas,
  loadImage,
  type ImageCrop,
} from "@/lib/image";
import {
  calculateSheetLayout,
  canvasToPrintJpeg,
  drawPassportSheet,
  getPhotoPixelSize,
  PHOTO_BACKGROUNDS,
  PHOTO_SIZE_PRESETS,
  PRINT_DPI,
  PRINT_SHEET_PRESETS,
  type PhotoBackgroundId,
} from "@/lib/passportPhoto";

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The image could not be processed. Try another image.";
}

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PassportPhotoMaker() {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [photoPresetId, setPhotoPresetId] = useState(PHOTO_SIZE_PRESETS[0].id);
  const [sheetPresetId, setSheetPresetId] = useState(PRINT_SHEET_PRESETS[1].id);
  const [backgroundId, setBackgroundId] =
    useState<PhotoBackgroundId>("white");
  const [crop, setCrop] = useState<ImageCrop>({ x: 0, y: 0, zoom: 1 });
  const [error, setError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [isDownloading, setIsDownloading] = useState<"photo" | "sheet" | null>(
    null,
  );
  const photoCanvasRef = useRef<HTMLCanvasElement>(null);
  const sheetCanvasRef = useRef<HTMLCanvasElement>(null);
  const dragPositionRef = useRef<{ x: number; y: number } | null>(null);
  const loadSequenceRef = useRef(0);

  const photoPreset =
    PHOTO_SIZE_PRESETS.find(({ id }) => id === photoPresetId) ??
    PHOTO_SIZE_PRESETS[0];
  const sheetPreset =
    PRINT_SHEET_PRESETS.find(({ id }) => id === sheetPresetId) ??
    PRINT_SHEET_PRESETS[1];
  const background =
    PHOTO_BACKGROUNDS.find(({ id }) => id === backgroundId) ??
    PHOTO_BACKGROUNDS[0];
  const photoSize = useMemo(
    () => getPhotoPixelSize(photoPreset),
    [photoPreset],
  );
  const layout = useMemo(
    () => calculateSheetLayout(sheetPreset, photoSize),
    [photoSize, sheetPreset],
  );

  useEffect(() => {
    let active = true;
    createSampleImage()
      .then((sample) => {
        if (active && loadSequenceRef.current === 0) {
          setImage(sample);
          setIsSample(true);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!image) {
      return;
    }

    const photoCanvas = photoCanvasRef.current;
    if (photoCanvas) {
      const previewScale = Math.min(
        1,
        420 / photoSize.width,
        500 / photoSize.height,
      );
      photoCanvas.width = Math.max(1, Math.round(photoSize.width * previewScale));
      photoCanvas.height = Math.max(
        1,
        Math.round(photoSize.height * previewScale),
      );
      const context = photoCanvas.getContext("2d");
      if (context) {
        drawImageToCanvas(
          context,
          image,
          photoCanvas.width,
          photoCanvas.height,
          "cover",
          background.color,
          crop,
        );
      }
    }

    const sheetCanvas = sheetCanvasRef.current;
    if (sheetCanvas) {
      const previewScale = Math.min(
        1,
        420 / layout.sheet.width,
        620 / layout.sheet.height,
      );
      sheetCanvas.width = Math.max(1, Math.round(layout.sheet.width * previewScale));
      sheetCanvas.height = Math.max(
        1,
        Math.round(layout.sheet.height * previewScale),
      );
      const context = sheetCanvas.getContext("2d");
      if (context) {
        drawPassportSheet(
          context,
          image,
          layout,
          background.color,
          crop,
          previewScale,
        );
      }
    }
  }, [background.color, crop, image, layout, photoSize.height, photoSize.width]);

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
        setImage(nextImage);
        setIsSample(false);
        setCrop({ x: 0, y: 0, zoom: 1 });
      }
    } catch (loadError: unknown) {
      if (loadSequenceRef.current === loadId) {
        setError(errorMessage(loadError));
      }
    } finally {
      if (loadSequenceRef.current === loadId) {
        setIsLoadingFile(false);
      }
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFile(event.currentTarget.files?.[0]);
    event.currentTarget.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDraggingFile(false);
    void handleFile(event.dataTransfer.files[0]);
  };

  const handleDragStart = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragPositionRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleDragMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const previousPosition = dragPositionRef.current;
    if (!previousPosition) {
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    if (bounds.width > 0 && bounds.height > 0) {
      setCrop((current) => ({
        ...current,
        x: Math.max(
          -1,
          Math.min(1, current.x - ((event.clientX - previousPosition.x) / bounds.width) * 2),
        ),
        y: Math.max(
          -1,
          Math.min(1, current.y - ((event.clientY - previousPosition.y) / bounds.height) * 2),
        ),
      }));
    }
    dragPositionRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleDragEnd = (event: PointerEvent<HTMLCanvasElement>) => {
    dragPositionRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const downloadPhoto = async () => {
    if (!image) {
      return;
    }
    setIsDownloading("photo");
    setError(null);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = photoSize.width;
      canvas.height = photoSize.height;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Your browser could not prepare the photo.");
      }
      drawImageToCanvas(
        context,
        image,
        photoSize.width,
        photoSize.height,
        "cover",
        background.color,
        crop,
      );
      const blob = await canvasToPrintJpeg(canvas);
      saveBlob(blob, `passport-photo-${photoPreset.fileName}.jpg`);
    } catch (downloadError: unknown) {
      setError(errorMessage(downloadError));
    } finally {
      setIsDownloading(null);
    }
  };

  const downloadSheet = async () => {
    if (!image) {
      return;
    }
    setIsDownloading("sheet");
    setError(null);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = layout.sheet.width;
      canvas.height = layout.sheet.height;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Your browser could not prepare the print sheet.");
      }
      drawPassportSheet(context, image, layout, background.color, crop);
      const blob = await canvasToPrintJpeg(canvas);
      saveBlob(blob, `passport-photo-sheet-${sheetPreset.fileName}.jpg`);
    } catch (downloadError: unknown) {
      setError(errorMessage(downloadError));
    } finally {
      setIsDownloading(null);
    }
  };

  const controls = (
    <>
      <p className="w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink text-sm">
        Your files never leave your device. Photos are processed in this browser.
      </p>

      <label
        onDragOver={(event) => {
          event.preventDefault();
          setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={handleDrop}
        className={`flex min-h-24 cursor-pointer flex-col justify-center rounded-[20px] border border-dashed px-4 py-4 focus-within:outline focus-within:outline-2 focus-within:outline-accent ${
          isDraggingFile ? "border-accent bg-surface" : "border-line bg-surface"
        }`}
      >
        <span className="font-medium">
          {isLoadingFile ? "Opening photo..." : "Choose a photo or drop it here"}
        </span>
        <span className="mt-1 text-sm text-muted">
          Use a JPG, PNG, or WebP image up to 25 MB.
        </span>
        {isSample ? (
          <span className="mt-1 text-sm text-muted">
            Showing a sample picture. Choose your own photo to replace it.
          </span>
        ) : null}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onChange={handleFileChange}
          disabled={isLoadingFile || isDownloading !== null}
          className="sr-only"
        />
      </label>

      <label className="block max-w-sm">
        <span className="mb-1 block text-[13px] font-medium text-muted">
          Photo size
        </span>
        <select
          value={photoPresetId}
          onChange={(event) => setPhotoPresetId(event.target.value)}
          className="w-full w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
        >
          {PHOTO_SIZE_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block max-w-sm">
        <span className="mb-1 block text-[13px] font-medium text-muted">
          Print sheet
        </span>
        <select
          value={sheetPresetId}
          onChange={(event) => setSheetPresetId(event.target.value)}
          className="w-full w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
        >
          {PRINT_SHEET_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block max-w-sm">
        <span className="mb-1 block text-[13px] font-medium text-muted">
          Background colour
        </span>
        <select
          value={backgroundId}
          onChange={(event) =>
            setBackgroundId(event.target.value as PhotoBackgroundId)
          }
          className="w-full w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
        >
          {PHOTO_BACKGROUNDS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block max-w-sm">
        <span className="mb-1 flex justify-between gap-3 text-[13px] font-medium text-muted">
          <span>Zoom</span>
          <span>{crop.zoom.toFixed(1)}×</span>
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
        />
      </label>

      <label className="block max-w-sm">
        <span className="mb-1 flex justify-between gap-3 text-[13px] font-medium text-muted">
          <span>Left / right position</span>
          <span>{Math.round(crop.x * 100)}%</span>
        </span>
        <input
          type="range"
          min="-100"
          max="100"
          step="1"
          value={Math.round(crop.x * 100)}
          onChange={(event) =>
            setCrop((current) => ({
              ...current,
              x: Number(event.target.value) / 100,
            }))
          }
          className="w-full accent-accent"
        />
      </label>

      <label className="block max-w-sm">
        <span className="mb-1 flex justify-between gap-3 text-[13px] font-medium text-muted">
          <span>Up / down position</span>
          <span>{Math.round(crop.y * 100)}%</span>
        </span>
        <input
          type="range"
          min="-100"
          max="100"
          step="1"
          value={Math.round(crop.y * 100)}
          onChange={(event) =>
            setCrop((current) => ({
              ...current,
              y: Number(event.target.value) / 100,
            }))
          }
          className="w-full accent-accent"
        />
      </label>

      <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
        <li>Keep the face centred.</li>
        <li>Use a plain background.</li>
        <li>Avoid shadows on the face and background.</li>
      </ul>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </>
  );

  const result = (
    <div className="space-y-5">
      <section className="space-y-2">
        <h2 className="font-heading tracking-tight text-xl font-medium">Single photo</h2>
        <div className="flex min-h-56 items-center justify-center border border-line bg-surface p-3">
          {image ? (
            <canvas
              ref={photoCanvasRef}
              role="img"
              onPointerDown={handleDragStart}
              onPointerMove={handleDragMove}
              onPointerUp={handleDragEnd}
              onPointerCancel={handleDragEnd}
              className="max-h-80 max-w-full touch-none cursor-move"
              aria-label={`${photoPreset.label} photo preview. Drag to move the photo.`}
            />
          ) : (
            <p className="text-sm text-muted">Choose a photo to preview it.</p>
          )}
        </div>
        <p className="text-[13px] text-muted">
          {photoPreset.label} · {photoSize.width} × {photoSize.height} px at{" "}
          {PRINT_DPI} dpi
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-heading tracking-tight text-xl font-medium">Print sheet</h2>
        <div className="flex min-h-64 items-center justify-center border border-line bg-surface p-3">
          {image ? (
            <canvas
              ref={sheetCanvasRef}
              role="img"
              className="max-h-[32rem] max-w-full"
              aria-label={`${layout.copies} photo copies on a ${sheetPreset.label} print sheet`}
            />
          ) : (
            <p className="text-sm text-muted">The print sheet preview appears here.</p>
          )}
        </div>
        <p className="text-[13px] text-muted">
          {layout.copies} {layout.copies === 1 ? "copy" : "copies"} ·{" "}
          {sheetPreset.label} · {layout.sheet.width} × {layout.sheet.height} px
          at {PRINT_DPI} dpi
        </p>
      </section>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void downloadPhoto()}
          disabled={!image || isDownloading !== null}
          className="rounded-full border border-accent bg-accent px-6 py-3 font-medium text-background transition hover:-translate-y-px hover:opacity-90 disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-muted"
        >
          {isDownloading === "photo" ? "Preparing photo..." : "Download single photo"}
        </button>
        <button
          type="button"
          onClick={() => void downloadSheet()}
          disabled={!image || !layout.copies || isDownloading !== null}
          className="rounded-full border border-ink bg-surface px-6 py-3 font-medium text-ink hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:border-line disabled:text-muted"
        >
          {isDownloading === "sheet" ? "Preparing sheet..." : "Download print sheet"}
        </button>
      </div>
      <p className="text-sm text-muted">
        Print the sheet at 100% or “actual size”. Do not select “fit to page”.
      </p>
    </div>
  );

  return (
    <ToolLayout
      title="Passport photo maker"
      intro="Crop a photo, choose a background, and make a print sheet."
      sectionLabel="Photo tools"
      controls={controls}
      result={result}
      guide={
        <p className="text-sm text-muted">
          Check the required photo size in your application instructions. This
          tool does not remove backgrounds.
        </p>
      }
    />
  );
}
