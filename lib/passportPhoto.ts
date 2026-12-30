import {
  drawImageToCanvas,
  type ImageCrop,
} from "./image";

export type PhotoSizePreset = {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
  fileName: string;
};

export type PrintSheetPreset = {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
  fileName: string;
};

export type PixelSize = {
  width: number;
  height: number;
};

export type SheetLayout = {
  sheet: PixelSize;
  photo: PixelSize;
  gap: number;
  columns: number;
  rows: number;
  copies: number;
  positions: Array<{ x: number; y: number }>;
};

export const PRINT_DPI = 300;

export const PHOTO_SIZE_PRESETS: PhotoSizePreset[] = [
  {
    id: "35x45mm",
    label: "35 × 45 mm",
    widthMm: 35,
    heightMm: 45,
    fileName: "35x45mm",
  },
  {
    id: "2x2in",
    label: "2 × 2 in",
    widthMm: 50.8,
    heightMm: 50.8,
    fileName: "2x2in",
  },
];

export const PRINT_SHEET_PRESETS: PrintSheetPreset[] = [
  {
    id: "4x6in",
    label: "4 × 6 in",
    widthMm: 101.6,
    heightMm: 152.4,
    fileName: "4x6in",
  },
  {
    id: "5x7in",
    label: "5 × 7 in",
    widthMm: 127,
    heightMm: 177.8,
    fileName: "5x7in",
  },
  {
    id: "a4",
    label: "A4",
    widthMm: 210,
    heightMm: 297,
    fileName: "a4",
  },
];

export const PHOTO_BACKGROUNDS = [
  { id: "white", label: "White", color: "#ffffff" },
  { id: "off-white", label: "Off-white", color: "#f5f4ed" },
  { id: "light-blue", label: "Light blue", color: "#dce8f4" },
] as const;

export type PhotoBackgroundId = (typeof PHOTO_BACKGROUNDS)[number]["id"];

export function mmToPixels(mm: number, dpi = PRINT_DPI): number {
  return Math.round((mm * dpi) / 25.4);
}

export function getPhotoPixelSize(
  preset: PhotoSizePreset,
  dpi = PRINT_DPI,
): PixelSize {
  return {
    width: mmToPixels(preset.widthMm, dpi),
    height: mmToPixels(preset.heightMm, dpi),
  };
}

export function calculateSheetLayout(
  sheetPreset: PrintSheetPreset,
  photoSize: PixelSize,
  dpi = PRINT_DPI,
): SheetLayout {
  const sheet = {
    width: mmToPixels(sheetPreset.widthMm, dpi),
    height: mmToPixels(sheetPreset.heightMm, dpi),
  };
  const gap = mmToPixels(2, dpi);
  const columns = Math.max(
    0,
    Math.floor((sheet.width + gap) / (photoSize.width + gap)),
  );
  const rows = Math.max(
    0,
    Math.floor((sheet.height + gap) / (photoSize.height + gap)),
  );
  const copies = columns * rows;
  const usedWidth =
    columns * photoSize.width + Math.max(0, columns - 1) * gap;
  const usedHeight = rows * photoSize.height + Math.max(0, rows - 1) * gap;
  const startX = Math.floor((sheet.width - usedWidth) / 2);
  const startY = Math.floor((sheet.height - usedHeight) / 2);
  const positions = Array.from({ length: copies }, (_, index) => ({
    x: startX + (index % columns) * (photoSize.width + gap),
    y:
      startY +
      Math.floor(index / columns) * (photoSize.height + gap),
  }));

  return {
    sheet,
    photo: photoSize,
    gap,
    columns,
    rows,
    copies,
    positions,
  };
}

export function drawPassportSheet(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  layout: SheetLayout,
  background: string,
  crop: ImageCrop,
  scale = 1,
): void {
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  context.strokeStyle = "#5a6075";
  context.lineWidth = 1 / scale;

  layout.positions.forEach(({ x, y }) => {
    context.save();
    context.translate(x * scale, y * scale);
    context.scale(scale, scale);
    // Background removal can be applied to the source before drawing each copy.
    drawImageToCanvas(
      context,
      image,
      layout.photo.width,
      layout.photo.height,
      "cover",
      background,
      crop,
    );
    context.strokeRect(
      0.5,
      0.5,
      layout.photo.width - 1,
      layout.photo.height - 1,
    );
    context.restore();
  });
}

export function addJfifDensity(
  jpeg: Uint8Array,
  dpi = PRINT_DPI,
): Uint8Array {
  if (
    jpeg.length < 2 ||
    jpeg[0] !== 0xff ||
    jpeg[1] !== 0xd8 ||
    !Number.isInteger(dpi) ||
    dpi < 1 ||
    dpi > 65535
  ) {
    throw new Error("The JPEG could not be prepared for printing.");
  }

  const output = new Uint8Array(jpeg);
  let offset = 2;

  while (offset + 4 <= output.length && output[offset] === 0xff) {
    while (output[offset] === 0xff) {
      offset += 1;
    }

    const marker = output[offset];
    offset += 1;
    if (marker === 0xda || marker === 0xd9) {
      break;
    }

    const segmentLength = (output[offset] << 8) | output[offset + 1];
    if (segmentLength < 2 || offset + segmentLength > output.length) {
      break;
    }

    const hasJfifIdentifier =
      marker === 0xe0 &&
      segmentLength >= 16 &&
      output[offset + 2] === 0x4a &&
      output[offset + 3] === 0x46 &&
      output[offset + 4] === 0x49 &&
      output[offset + 5] === 0x46 &&
      output[offset + 6] === 0;

    if (hasJfifIdentifier) {
      output[offset + 9] = 1;
      output[offset + 10] = (dpi >> 8) & 0xff;
      output[offset + 11] = dpi & 0xff;
      output[offset + 12] = (dpi >> 8) & 0xff;
      output[offset + 13] = dpi & 0xff;
      return output;
    }

    offset += segmentLength;
  }

  const jfif = new Uint8Array([
    0xff,
    0xe0,
    0x00,
    0x10,
    0x4a,
    0x46,
    0x49,
    0x46,
    0x00,
    0x01,
    0x01,
    0x01,
    (dpi >> 8) & 0xff,
    dpi & 0xff,
    (dpi >> 8) & 0xff,
    dpi & 0xff,
    0x00,
    0x00,
  ]);
  const withJfif = new Uint8Array(output.length + jfif.length);
  withJfif.set(output.subarray(0, 2));
  withJfif.set(jfif, 2);
  withJfif.set(output.subarray(2), 2 + jfif.length);
  return withJfif;
}

export async function canvasToPrintJpeg(
  canvas: HTMLCanvasElement,
): Promise<Blob> {
  const jpeg = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        reject(new Error("The photo could not be saved as a JPEG."));
      },
      "image/jpeg",
      0.92,
    );
  });
  const bytes = new Uint8Array(await jpeg.arrayBuffer());
  const printReadyBytes = addJfifDensity(bytes);
  const buffer = new ArrayBuffer(printReadyBytes.byteLength);
  new Uint8Array(buffer).set(printReadyBytes);
  return new Blob([buffer], { type: "image/jpeg" });
}
